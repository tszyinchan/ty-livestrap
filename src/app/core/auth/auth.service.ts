import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { Session } from '@supabase/supabase-js';
import { NotificationService } from '../notification/notification.service';
import { SupabaseService } from '../supabase/supabase.service';
import {
  AuthProvider,
  LIVESTRAP_PRODUCT,
  RedeemResult,
  RedeemStatus,
} from './auth.model';

const SECONDS_PER_MINUTE = 60;
const UNEXPECTED_REDEEM = 'UNEXPECTED_REDEEM';
/** Set before GitHub / Google redirect so `/` can send the user onward. */
const AFTER_SIGN_IN_KEY = 'livestrap-after-sign-in';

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
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly sessionState = signal<Session | null>(null);
  private readonly readyState = signal(false);
  private readonly accessState = signal(false);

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

  constructor() {
    // Prerender has no stored session. Leave `ready` false so the HTML matches
    // the browser's first paint ("Checking session") and hydration stays aligned.
    if (!this.browser) return;
    this.supabase.auth.onAuthStateChange((_event, session) => {
      this.sessionState.set(session);
      // Supabase advises against awaiting client calls inside this callback.
      setTimeout(() => void this.refreshAccess().finally(() => this.readyState.set(true)), 0);
    });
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
   * Redirects to the provider. A guest keeps the same account and data
   * (`linkIdentity`); anyone else just signs in. `replaceGuest` signs the
   * guest out first, for people who already have an account: the guest
   * data stays behind.
   */
  async signInWithProvider(provider: AuthProvider, replaceGuest = false): Promise<boolean> {
    this.busy.set(true);
    const link = this.isGuest() && !replaceGuest;
    try {
      if (replaceGuest) {
        const { error: signOutError } = await this.supabase.auth.signOut();
        if (signOutError) throw signOutError;
      }
      const options = { redirectTo: `${this.document.location.origin}/` };
      this.rememberAfterSignIn();
      const { error } = link
        ? await this.supabase.auth.linkIdentity({ provider, options })
        : await this.supabase.auth.signInWithOAuth({ provider, options });
      if (error) throw error;
      return true;
    } catch (error: unknown) {
      this.clearAfterSignIn();
      const taken = link && identityAlreadyLinked(error);
      this.notification.handleError(
        this.transloco.translate(taken ? 'auth.identityTaken' : 'auth.signInFailed'),
        taken ? new Error(this.transloco.translate('auth.identityTakenDetail')) : error,
      );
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
    if (!this.browser) return;
    try {
      sessionStorage.setItem(AFTER_SIGN_IN_KEY, '1');
    } catch {
      // Private mode can block sessionStorage. The user stays on the landing page.
    }
  }

  private clearAfterSignIn(): void {
    if (!this.browser) return;
    try {
      sessionStorage.removeItem(AFTER_SIGN_IN_KEY);
    } catch {
      // Same as rememberAfterSignIn: storage may be unavailable.
    }
  }
}

function identityAlreadyLinked(error: unknown): boolean {
  const code = errorField(error, 'code').toLowerCase();
  const message = errorField(error, 'message').toLowerCase();
  return (
    code === 'identity_already_exists' ||
    message.includes('already linked') ||
    message.includes('identity is already')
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
