import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { AuthProvider } from '../../core/auth/auth.model';
import { AuthService } from '../../core/auth/auth.service';
import { PanelCrossing } from '../../core/panel-crossing/panel-crossing.service';
import { environment } from '../../../environments/environment';
import { ConfirmService } from '../../ui/confirm-dialog/confirm.service';
import { ProviderMark } from './provider-mark';

/**
 * GitHub, Google and (when enabled) email-code sign-in.
 * A guest keeps the same account and data; "I already have an account" signs
 * the guest out first.
 */
@Component({
  selector: 'app-sign-in-options',
  imports: [FormsModule, TranslocoDirective, ProviderMark],
  templateUrl: './sign-in-options.html',
  styleUrl: './sign-in-options.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignInOptions {
  protected readonly auth = inject(AuthService);
  private readonly confirmService = inject(ConfirmService);
  private readonly transloco = inject(TranslocoService);
  private readonly crossing = inject(PanelCrossing);

  /** Show the "I already have an account" link (guests only). */
  readonly offerExistingAccount = input(false);
  /** The entry dialog hides email. The landing account section keeps it. */
  readonly showEmail = input(true);
  /** The entry dialog stretches the provider buttons. */
  readonly fullWidth = input(false, { transform: booleanAttribute });
  /** The entry dialog lists Google before GitHub. */
  readonly googleFirst = input(false, { transform: booleanAttribute });
  /** True in the entry dialog, so OAuth can skip a second narrow-screen notice. */
  readonly fromEntry = input(false, { transform: booleanAttribute });

  protected readonly AuthProvider = AuthProvider;
  protected readonly emailEnabled = computed(
    () => environment.emailSignIn === true && this.showEmail(),
  );
  protected readonly providerOrder = computed(() =>
    this.googleFirst()
      ? [AuthProvider.Google, AuthProvider.GitHub]
      : [AuthProvider.GitHub, AuthProvider.Google],
  );

  protected readonly email = signal('');
  protected readonly emailInvalid = signal(false);
  protected readonly code = signal('');
  protected readonly emailOpen = signal(false);
  protected readonly codeSent = signal(false);
  /** Next provider click replaces the guest (existing account). */
  protected readonly existingAccount = signal(false);

  /** True when the visitor may continue. Asks first if this leaves a guest session. */
  private async confirmLeavingGuest(): Promise<boolean> {
    if (!this.existingAccount()) return true;
    return this.confirmService.confirm({
      title: this.transloco.translate('auth.switchTitle'),
      message: this.transloco.translate('auth.switchMessage'),
      confirmLabel: this.transloco.translate('common.continue'),
      cancelLabel: this.transloco.translate('common.cancel'),
    });
  }

  protected async signInWith(provider: AuthProvider): Promise<void> {
    if (!(await this.confirmLeavingGuest())) return;
    if (this.fromEntry()) this.crossing.rememberSameFlow();
    const started = await this.auth.signInWithProvider(provider, this.existingAccount());
    if (!started && this.fromEntry()) this.crossing.forgetSameFlow();
  }

  protected async sendCode(): Promise<void> {
    const email = this.email().trim();
    // Supabase rejects domains whose final part is shorter than 2 letters.
    this.emailInvalid.set(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email));
    if (this.emailInvalid()) return;
    if (!(await this.confirmLeavingGuest())) return;
    if (await this.auth.sendEmailCode(email, this.existingAccount())) {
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
