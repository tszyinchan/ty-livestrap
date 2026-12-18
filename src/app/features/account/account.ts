import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { AuthProvider, RedeemStatus } from '../../core/auth/auth.model';
import { AuthService } from '../../core/auth/auth.service';
import { ConfirmService } from '../../ui/confirm-dialog/confirm.service';
import { ProviderMark } from '../landing/provider-mark';

/**
 * Signed-in account page. Guests link Google or GitHub, or give up the guest.
 * Registered users redeem an invite code and sign out. Public styling.
 */
@Component({
  selector: 'app-account',
  imports: [FormsModule, RouterLink, TranslocoDirective, ProviderMark],
  templateUrl: './account.html',
  styleUrl: './account.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Account {
  protected readonly auth = inject(AuthService);
  private readonly confirm = inject(ConfirmService);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);

  protected readonly AuthProvider = AuthProvider;
  protected readonly inviteCode = signal('');
  protected readonly existingOpen = signal(false);

  constructor() {
    effect(() => {
      if (!this.auth.ready()) return;
      if (!this.auth.existingAccountHint()) return;
      untracked(() => {
        if (this.auth.consumeExistingAccountHint()) this.existingOpen.set(true);
      });
    });
  }

  protected async linkProvider(provider: AuthProvider): Promise<void> {
    await this.auth.signInWithProvider(provider);
  }

  protected async signInExisting(provider: AuthProvider): Promise<void> {
    const ok = await this.confirm.confirm({
      title: this.transloco.translate('account.replaceConfirmTitle'),
      message: this.transloco.translate('account.replaceConfirm'),
      confirmLabel: this.transloco.translate('common.continue'),
    });
    if (!ok) return;
    await this.auth.signInWithProvider(provider, true);
  }

  protected async giveUpGuest(): Promise<void> {
    const ok = await this.confirm.confirm({
      title: this.transloco.translate('account.giveUpConfirmTitle'),
      message: this.transloco.translate('account.giveUpConfirm'),
      confirmLabel: this.transloco.translate('account.giveUp'),
      destructive: true,
    });
    if (!ok) return;
    if (await this.auth.deleteOwnGuest()) {
      await this.router.navigateByUrl('/');
    }
  }

  protected async redeemInvite(): Promise<void> {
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
    await this.router.navigateByUrl('/');
  }
}
