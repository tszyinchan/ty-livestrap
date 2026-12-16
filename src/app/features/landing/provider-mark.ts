import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AuthProvider } from '../../core/auth/auth.model';

/**
 * Provider marks on the sign-in buttons, unmodified.
 * Google's sign-in branding uses the four-color G beside "Continue with Google".
 * The GitHub mark only names that sign-in method.
 */
@Component({
  selector: 'app-provider-mark',
  templateUrl: './provider-mark.html',
  styleUrl: './provider-mark.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class ProviderMark {
  readonly provider = input.required<AuthProvider>();

  protected readonly AuthProvider = AuthProvider;
}
