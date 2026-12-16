import { ViewportScroller } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnDestroy, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthProvider, RedeemStatus } from '../../core/auth/auth.model';
import { AuthService } from '../../core/auth/auth.service';
import { Button } from '../../ui/button/button';
import { Icon } from '../../ui/icon/icon';
import { LandingDemo } from './landing-demo';
import { ProviderMark } from './provider-mark';
import { SignInOptions } from './sign-in-options';

/** Sticky header, plus a little air. Matches `scroll-margin-top` in the scss. */
const ANCHOR_OFFSET_PX = 96;

const PAGE_TITLE = 'LiveStrap - Broadcast graphics for OBS, controlled from your browser';

/**
 * Product page. Visitors start as a guest, or sign in with GitHub, Google,
 * or an email code when that is enabled. A registered user enters an invite
 * code here. The preview is local state only.
 */
@Component({
  selector: 'app-landing',
  imports: [FormsModule, RouterLink, Button, Icon, LandingDemo, ProviderMark, SignInOptions],
  templateUrl: './landing.html',
  styleUrl: './landing.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Landing implements OnDestroy {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly documentTitle = inject(Title);
  private readonly scroller = inject(ViewportScroller);

  protected readonly AuthProvider = AuthProvider;
  protected readonly emailEnabled = environment.emailSignIn === true;

  protected readonly inviteCode = signal('');
  protected readonly email = signal('');
  protected readonly emailInvalid = signal(false);
  protected readonly code = signal('');
  protected readonly emailOpen = signal(false);
  protected readonly codeSent = signal(false);

  constructor() {
    this.documentTitle.setTitle(PAGE_TITLE);
    this.scroller.setOffset([0, ANCHOR_OFFSET_PX]);
  }

  ngOnDestroy(): void {
    this.scroller.setOffset([0, 0]);
  }

  protected async startAsGuest(): Promise<void> {
    if (await this.auth.continueAsGuest()) {
      await this.router.navigateByUrl('/panel');
    }
  }

  /** Same path as SignInOptions for a visitor who is not leaving a guest session. */
  protected async signInWith(provider: AuthProvider): Promise<void> {
    await this.auth.signInWithProvider(provider);
  }

  protected async redeem(): Promise<void> {
    const code = this.inviteCode().trim();
    if (!code) return;
    const result = await this.auth.redeemInviteCode(code);
    if (
      result?.status === RedeemStatus.Redeemed ||
      result?.status === RedeemStatus.AlreadyHasAccess
    ) {
      this.inviteCode.set('');
    }
  }

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
  }

  protected async sendCode(): Promise<void> {
    const email = this.email().trim();
    // Supabase rejects domains whose final part is shorter than 2 letters.
    this.emailInvalid.set(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email));
    if (this.emailInvalid()) return;
    if (await this.auth.sendEmailCode(email)) {
      this.codeSent.set(true);
    }
  }

  protected async verifyCode(): Promise<void> {
    const ok = await this.auth.verifyEmailCode(this.email().trim(), this.code());
    if (ok) {
      this.code.set('');
      this.codeSent.set(false);
      this.emailOpen.set(false);
    }
  }

  protected restartEmail(): void {
    this.codeSent.set(false);
    this.code.set('');
  }
}
