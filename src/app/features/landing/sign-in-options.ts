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
import { TranslocoDirective } from '@jsverse/transloco';
import { AuthProvider } from '../../core/auth/auth.model';
import { AuthService } from '../../core/auth/auth.service';
import { PanelCrossing } from '../../core/panel-crossing/panel-crossing.service';
import { environment } from '../../../environments/environment';
import { ProviderMark } from './provider-mark';

/**
 * GitHub, Google and (when enabled) email-code sign-in.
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
  private readonly crossing = inject(PanelCrossing);

  /** The entry dialog hides email. */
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

  protected async signInWith(provider: AuthProvider): Promise<void> {
    if (this.fromEntry()) this.crossing.rememberSameFlow();
    const started = await this.auth.signInWithProvider(provider);
    if (!started && this.fromEntry()) this.crossing.forgetSameFlow();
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
