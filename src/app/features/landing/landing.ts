import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { RedeemStatus } from '../../core/auth/auth.model';
import { AuthService } from '../../core/auth/auth.service';
import { I18nSlot, I18nText } from '../../core/i18n/i18n-text';
import { Icon } from '../../ui/icon/icon';
import { EntryDialog } from './entry-dialog';
import { LandingDemo } from './landing-demo';
import { SignInOptions } from './sign-in-options';

/**
 * Product page. Visitors open the entry dialog to sign in or continue as a guest.
 * A registered user enters an invite code here. The preview is local state only.
 */
@Component({
  selector: 'app-landing',
  imports: [
    FormsModule,
    RouterLink,
    TranslocoDirective,
    Icon,
    I18nText,
    I18nSlot,
    LandingDemo,
    SignInOptions,
  ],
  templateUrl: './landing.html',
  styleUrl: './landing.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Landing {
  protected readonly auth = inject(AuthService);
  private readonly entryDialog = inject(EntryDialog);

  protected readonly inviteCode = signal('');

  protected openEntry(): void {
    void this.entryDialog.open();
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
}
