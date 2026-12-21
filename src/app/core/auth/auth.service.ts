import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { Session } from '@supabase/supabase-js';
import { NotificationService } from '../notification/notification.service';
import { SupabaseService } from '../supabase/supabase.service';
import {
  AuthProvider,
  LIVESTRAP_PRODUCT,
  OAUTH_PROMPT_SELECT_ACCOUNT,
  RedeemResult,
  RedeemStatus,
} from './auth.model';

const SECONDS_PER_MINUTE = 60;
const UNEXPECTED_REDEEM = 'UNEXPECTED_REDEEM';
/** Set before GitHub / Google redirect so `/` can send the user onward. */
const AFTER_SIGN_IN_KEY = 'livestrap-after-sign-in';
/** Set before a guest `linkIdentity` redirect so a taken identity returns to Account. */
const GUEST_LINK_KEY = 'livestrap-guest-link';
/** Survives the cleaned callback URL so Account can keep the taken-identity warning. */
const IDENTITY_TAKEN_KEY = 'livestrap-identity-taken';
/** Page that started GitHub / Google. The callback must land here, not on `/` first. */
const AUTH_RETURN_KEY = 'livestrap-auth-return';

function parseRedeemResult(raw: unknown): RedeemResult {
  const value = typeof raw === 'object' && raw !== null ? raw : {};
  const status = 'status' in value ? value.status : null;
  if (!Object.values(RedeemStatus).includes(status as RedeemStatus)) {
    throw new Error(UNEXPECTED_REDEEM);
  }
  const result: RedeemResult = { status: status as RedeemStatus };
  if ('attemptsLeft' in value && typeof value.attemptsLeft === 'number') {
    result.attemptsLeft = value.attemptsLeft;
  }
  if ('retryAfterSeconds' in value && typeof value.retryAfterSeconds === 'number') {
    result.retryAfterSeconds = value.retryAfterSeconds;
  }
  if ('products' in value && Array.isArray(value.products)) {
    result.products = value.products.filter(
      (item): item is string => typeof item === 'string',
    );
  }
  return result;
}

/**
 * Session and access state. A visitor is a guest (anonymous session), or a
 * registered user (GitHub / Google / email) who may hold the `livestrap`
 * product through an invite code.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly notification = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly sessionState = signal<Session | null>(null);
  private readonly readyState = signal(false);
  private readonly accessState = signal(false);
  private readonly identityTakenNoticeState = signal(false);
  /** Read before Supabase finishes the redirect, then cleared from the URL. */
  private pendingCallbackError: AuthCallbackError | null = null;
  private callbackErrorReported = false;

  /** True once the stored session has been read. Guards wait for this. */
  readonly ready = this.readyState.asReadonly();
  readonly session = this.sessionState.asReadonly();
  /** Registered user holding the `livestrap` product (invite code redeemed). */
  readonly hasAccess = this.accessState.asReadonly();
  readonly busy = signal(false);

  readonly userId = computed(() => this.sessionState()?.user.id ?? null);
  readonly isSignedIn = computed(() => this.sessionState() !== null);
  readonly isGuest = computed(() => this.sessionState()?.user.is_anonymous === true);
  readonly email = computed(() => this.sessionState()?.user.email ?? null);
  /** Guest link hit an existing Google / GitHub account. Account shows this inline. */
  readonly identityTakenNotice = this.identityTakenNoticeState.asReadonly();

  constructor() {
    // Prerender has no stored session. Leave `ready` false so the HTML matches
    // the browser's first paint ("Checking session") and hydration stays aligned.
    if (!this.browser) return;
    if (this.restoreAuthReturnPath()) return;
    this.pendingCallbackError = readAuthCallbackError(this.document.location.href);
    this.identityTakenNoticeState.set(this.readFlag(IDENTITY_TAKEN_KEY));
    this.listenForRestoredPage();
    this.supabase.auth.onAuthStateChange((_event, session) => {
      // A failed OAuth return can emit a brief null session. Keep the stored
      // guest until initialize finishes, otherwise `/account` flashes `/`.
      if (session || this.readyState()) this.sessionState.set(session);
      if (session && session.user.is_anonymous !== true) this.clearIdentityTaken();
      // Supabase advises against awaiting client calls inside this callback.
      setTimeout(() => {
        void this.finishAuthInit().finally(() => {
          this.readyState.set(true);
          this.reportAuthCallbackError();
        });
      }, 0);
    });
  }

  /** True while `/account` is finishing a GitHub / Google return. */
  holdAccountDuringCallback(): boolean {
    if (!this.browser) return false;
    if (this.readFlag(GUEST_LINK_KEY) || this.readReturnPath() === '/account') return true;
    return (
      this.pendingCallbackError !== null ||
      readAuthCallbackError(this.document.location.href) !== null ||
      hasAuthCallbackCode(this.document.location.href)
    );
  }

  /** Reads `core_has_product`. Guests never hold a product. */
  async refreshAccess(): Promise<void> {
    if (!this.isSignedIn() || this.isGuest()) {
      this.accessState.set(false);
      return;
    }
    const { data, error } = await this.supabase.rpc('core_has_product', {
      p_product: LIVESTRAP_PRODUCT,
    });
    if (error) {
      this.accessState.set(false);
      this.notification.handleError(this.transloco.translate('auth.accessFailed'), error);
      return;
    }
    this.accessState.set(data === true);
  }

  async continueAsGuest(): Promise<boolean> {
    this.busy.set(true);
    try {
      const { data, error } = await this.supabase.auth.signInAnonymously();
      if (error) throw error;
      // `onAuthStateChange` also writes this. Apply it now so the caller can
      // load packages before that callback runs.
      if (data.session) this.sessionState.set(data.session);
      this.clearAfterSignIn();
      return true;
    } catch (error: unknown) {
      this.notification.handleError(this.transloco.translate('auth.guestFailed'), error);
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  /**
   * Redirects to the provider in this tab. A guest keeps the same account
   * and data (`linkIdentity`); anyone else just signs in.
   */
  async signInWithProvider(provider: AuthProvider): Promise<boolean> {
    this.busy.set(true);
    let link = false;
    try {
      this.clearIdentityTaken();
      this.stripAuthCallbackErrors();
      await this.restoreSession();
      link = this.isGuest();
      const origin = this.document.location.origin;
      const returnPath = link ? '/account' : '/';
      // Return to the page that started the provider, success or failure.
      // Ask Google and GitHub to show the account picker so a retry can use
      // a different account after `identity_already_exists`.
      const options = {
        redirectTo: `${origin}${returnPath === '/' ? '/' : returnPath}`,
        queryParams: { prompt: OAUTH_PROMPT_SELECT_ACCOUNT },
      };
      this.rememberReturnPath(returnPath);
      if (link) this.rememberGuestLink();
      else this.rememberAfterSignIn();
      const { error } = link
        ? await this.supabase.auth.linkIdentity({ provider, options })
        : await this.supabase.auth.signInWithOAuth({ provider, options });
      if (error) throw error;
      return true;
    } catch (error: unknown) {
      this.clearAfterSignIn();
      this.clearGuestLink();
      this.clearReturnPath();
      const taken = link && identityAlreadyLinked(error);
      if (taken) {
        this.showIdentityTaken();
        return false;
      }
      this.notification.handleError(this.transloco.translate('auth.signInFailed'), error);
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  /** Sends a 6-digit code. A guest attaches the email to the same account. */
  async sendEmailCode(email: string, replaceGuest = false): Promise<boolean> {
    this.busy.set(true);
    try {
      if (replaceGuest) {
        const { error: signOutError } = await this.supabase.auth.signOut();
        if (signOutError) throw signOutError;
      }
      const { error } = this.isGuest()
        ? await this.supabase.auth.updateUser({ email })
        : await this.supabase.auth.signInWithOtp({
            email,
            options: { shouldCreateUser: true },
          });
      if (error) throw error;
      this.notification.showSuccess(this.transloco.translate('auth.codeSent', { email }));
      return true;
    } catch (error: unknown) {
      this.notification.handleError(this.transloco.translate('auth.codeSendFailed'), error);
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  async verifyEmailCode(email: string, code: string): Promise<boolean> {
    this.busy.set(true);
    try {
      const { error } = await this.supabase.auth.verifyOtp({
        email,
        token: code.trim(),
        type: this.isGuest() ? 'email_change' : 'email',
      });
      if (error) throw error;
      return true;
    } catch (error: unknown) {
      this.notification.handleError(this.transloco.translate('auth.codeCheckFailed'), error);
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  /** Registered users only. The database rejects guests. */
  async redeemInviteCode(code: string): Promise<RedeemResult | null> {
    this.busy.set(true);
    try {
      const { data, error } = await this.supabase.rpc('core_redeem_invite_code', {
        p_code: code,
      });
      if (error) throw error;
      const result = parseRedeemResult(data);
      switch (result.status) {
        case RedeemStatus.Redeemed:
        case RedeemStatus.AlreadyHasAccess:
          await this.refreshAccess();
          this.notification.showSuccess(this.transloco.translate('auth.inviteAccepted'));
          break;
        case RedeemStatus.Invalid:
          this.notification.handleError(
            this.transloco.translate('common.inviteCode'),
            new Error(
              this.transloco.translate('auth.inviteInvalid', {
                count: result.attemptsLeft ?? 0,
              }),
            ),
          );
          break;
        case RedeemStatus.Locked:
          this.notification.handleError(
            this.transloco.translate('common.inviteCode'),
            new Error(
              this.transloco.translate('auth.inviteLocked', {
                count: Math.ceil((result.retryAfterSeconds ?? 0) / SECONDS_PER_MINUTE),
              }),
            ),
          );
          break;
      }
      return result;
    } catch (error: unknown) {
      const detail =
        error instanceof Error && error.message === UNEXPECTED_REDEEM
          ? new Error(this.transloco.translate('auth.unexpected'))
          : error;
      this.notification.handleError(this.transloco.translate('auth.inviteFailed'), detail);
      return null;
    } finally {
      this.busy.set(false);
    }
  }

  async signOut(): Promise<void> {
    this.clearAfterSignIn();
    const { error } = await this.supabase.auth.signOut();
    if (error) {
      this.notification.handleError(this.transloco.translate('auth.signOutFailed'), error);
    }
  }

  /**
   * Deletes this anonymous account and its packages. Registered accounts
   * are rejected by the database.
   */
  async deleteOwnGuest(): Promise<boolean> {
    if (!this.isGuest()) {
      this.notification.handleError(
        this.transloco.translate('auth.guestDeleteFailed'),
        new Error(this.transloco.translate('auth.guestDeleteOnly')),
      );
      return false;
    }
    this.busy.set(true);
    try {
      const { error } = await this.supabase.rpc('livestrap_delete_own_guest');
      if (error) throw error;
      this.clearAfterSignIn();
      await this.supabase.auth.signOut();
      this.sessionState.set(null);
      this.accessState.set(false);
      this.notification.showSuccess(this.transloco.translate('auth.guestDeleted'));
      return true;
    } catch (error: unknown) {
      this.notification.handleError(this.transloco.translate('auth.guestDeleteFailed'), error);
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  /** True once after a GitHub / Google redirect. Clears the stored flag. */
  takeAfterSignIn(): boolean {
    if (!this.browser) return false;
    try {
      const pending = sessionStorage.getItem(AFTER_SIGN_IN_KEY) === '1';
      sessionStorage.removeItem(AFTER_SIGN_IN_KEY);
      return pending;
    } catch {
      return false;
    }
  }

  private rememberAfterSignIn(): void {
    this.writeFlag(AFTER_SIGN_IN_KEY);
  }

  private clearAfterSignIn(): void {
    this.clearFlag(AFTER_SIGN_IN_KEY);
  }

  private async finishAuthInit(): Promise<void> {
    await this.restoreSession();
    await this.refreshAccess();
  }

  private async restoreSession(): Promise<void> {
    if (this.sessionState()) return;
    const { data, error } = await this.supabase.auth.getSession();
    if (error || !data.session) return;
    this.sessionState.set(data.session);
  }

  private listenForRestoredPage(): void {
    const view = this.document.defaultView;
    if (!view) return;
    view.addEventListener('pageshow', (event) => {
      if (event.persisted) this.busy.set(false);
    });
  }

  private restoreAuthReturnPath(): boolean {
    const ret = this.readReturnPath();
    if (ret !== '/' && ret !== '/account') return false;
    const path = this.document.location.pathname;
    if (path === ret) return false;
    const href = this.document.location.href;
    if (
      !readAuthCallbackError(href) &&
      !hasAuthCallbackCode(href) &&
      !this.readFlag(GUEST_LINK_KEY) &&
      !this.readFlag(AFTER_SIGN_IN_KEY)
    ) {
      return false;
    }
    const next = `${ret}${this.document.location.search}${this.document.location.hash}`;
    this.document.location.replace(next);
    return true;
  }

  private rememberReturnPath(path: '/' | '/account'): void {
    if (!this.browser) return;
    try {
      sessionStorage.setItem(AUTH_RETURN_KEY, path);
    } catch {
      // Private mode can block sessionStorage. Auth still uses redirectTo.
    }
  }

  private readReturnPath(): string {
    if (!this.browser) return '';
    try {
      return sessionStorage.getItem(AUTH_RETURN_KEY) ?? '';
    } catch {
      return '';
    }
  }

  private clearReturnPath(): void {
    if (!this.browser) return;
    try {
      sessionStorage.removeItem(AUTH_RETURN_KEY);
    } catch {
      // Same as rememberReturnPath: storage may be unavailable.
    }
  }

  private stripAuthCallbackErrors(): void {
    const view = this.document.defaultView;
    if (!view) return;
    const url = new URL(view.location.href);
    let changed = false;
    for (const key of AUTH_ERROR_PARAMS) {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        changed = true;
      }
    }
    if (url.hash.startsWith('#')) {
      const hashParams = new URLSearchParams(url.hash.slice(1));
      for (const key of AUTH_ERROR_PARAMS) {
        if (hashParams.has(key)) {
          hashParams.delete(key);
          changed = true;
        }
      }
      const nextHash = hashParams.toString();
      url.hash = nextHash ? `#${nextHash}` : '';
    }
    if (!changed) return;
    view.history.replaceState(view.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  }

  private rememberGuestLink(): void {
    this.writeFlag(GUEST_LINK_KEY);
  }

  private clearGuestLink(): void {
    this.clearFlag(GUEST_LINK_KEY);
  }

  private showIdentityTaken(): void {
    this.identityTakenNoticeState.set(true);
    this.writeFlag(IDENTITY_TAKEN_KEY);
  }

  private clearIdentityTaken(): void {
    this.identityTakenNoticeState.set(false);
    this.clearFlag(IDENTITY_TAKEN_KEY);
  }

  private readFlag(key: string): boolean {
    if (!this.browser) return false;
    try {
      return sessionStorage.getItem(key) === '1';
    } catch {
      return false;
    }
  }

  private writeFlag(key: string): void {
    if (!this.browser) return;
    try {
      sessionStorage.setItem(key, '1');
    } catch {
      // Private mode can block sessionStorage. The user stays on the current page.
    }
  }

  private clearFlag(key: string): void {
    if (!this.browser) return;
    try {
      sessionStorage.removeItem(key);
    } catch {
      // Same as writeFlag: storage may be unavailable.
    }
  }

  /**
   * `linkIdentity` fails after the provider redirect. The error is only in
   * the return URL, so the earlier `linkIdentity()` call cannot show it.
   */
  private reportAuthCallbackError(): void {
    if (this.callbackErrorReported) return;
    const callback =
      this.pendingCallbackError ?? readAuthCallbackError(this.document.location.href);
    const guestLink = this.readFlag(GUEST_LINK_KEY);
    const returnPath = this.readReturnPath();
    if (!callback) {
      if (returnPath === '/') this.clearReturnPath();
      if (!guestLink && returnPath !== '/account') return;
      this.callbackErrorReported = true;
      this.clearGuestLink();
      this.clearReturnPath();
      this.stripAuthCallbackErrors();
      return;
    }
    this.callbackErrorReported = true;
    this.pendingCallbackError = null;
    this.clearAfterSignIn();
    this.clearGuestLink();
    this.clearReturnPath();
    this.stripAuthCallbackErrors();
    const dest =
      returnPath === '/account' || guestLink || this.isGuest()
        ? '/account'
        : returnPath === '/'
          ? '/'
          : this.document.location.pathname || '/';
    if (identityAlreadyLinked(callback) && this.isGuest()) {
      this.showIdentityTaken();
      if (this.document.location.pathname !== '/account') {
        void this.router.navigateByUrl('/account', { replaceUrl: true });
      }
      return;
    }
    this.notification.handleError(
      this.transloco.translate('auth.signInFailed'),
      new Error(callback.message || callback.code),
    );
    if (this.document.location.pathname !== dest) {
      void this.router.navigateByUrl(dest, { replaceUrl: true });
    }
  }
}

const AUTH_ERROR_PARAMS = ['error', 'error_code', 'error_description'] as const;

interface AuthCallbackError {
  code: string;
  message: string;
}

function identityAlreadyLinked(error: unknown): boolean {
  const code = (errorField(error, 'code') || detailsCode(error)).toLowerCase();
  const message = errorField(error, 'message').toLowerCase();
  return (
    code === 'identity_already_exists' ||
    code === 'email_exists' ||
    message.includes('already linked') ||
    message.includes('identity is already') ||
    message.includes('linked to another') ||
    message.includes('already been registered') ||
    message.includes('already registered')
  );
}

function errorField(error: unknown, key: 'code' | 'message'): string {
  if (typeof error !== 'object' || error === null) return '';
  if (key === 'code' && 'code' in error && typeof error.code === 'string') return error.code;
  if (key === 'message' && 'message' in error && typeof error.message === 'string') {
    return error.message;
  }
  return '';
}

function detailsCode(error: unknown): string {
  if (typeof error !== 'object' || error === null || !('details' in error)) return '';
  const details = error.details;
  if (typeof details !== 'object' || details === null || !('code' in details)) return '';
  return typeof details.code === 'string' ? details.code : '';
}

/** GoTrue puts the same error on the query string and in the hash. */
function readAuthCallbackError(href: string): AuthCallbackError | null {
  const url = new URL(href);
  const hash = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash;
  const hashParams = new URLSearchParams(hash);
  const code = firstParam(url.searchParams, hashParams, 'error_code');
  const message = firstParam(url.searchParams, hashParams, 'error_description');
  const error = firstParam(url.searchParams, hashParams, 'error');
  if (!code && !message && !error) return null;
  return { code, message: message || error };
}

function firstParam(
  search: URLSearchParams,
  hash: URLSearchParams,
  key: string,
): string {
  return search.get(key) || hash.get(key) || '';
}

function hasAuthCallbackCode(href: string): boolean {
  const url = new URL(href);
  const hash = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash;
  const hashParams = new URLSearchParams(hash);
  return Boolean(firstParam(url.searchParams, hashParams, 'code'));
}
