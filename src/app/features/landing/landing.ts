import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { AuthService } from '../../core/auth/auth.service';
import { I18nSlot, I18nText } from '../../core/i18n/i18n-text';
import { Icon } from '../../ui/icon/icon';
import { EntryDialog } from './entry-dialog';
import { LandingDemo } from './landing-demo';

/**
 * Product page. Visitors open the entry dialog to sign in or continue as a guest.
 * The preview is local state only.
 */
@Component({
  selector: 'app-landing',
  imports: [RouterLink, TranslocoDirective, Icon, I18nText, I18nSlot, LandingDemo],
  templateUrl: './landing.html',
  styleUrl: './landing.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Landing {
  protected readonly auth = inject(AuthService);
  private readonly entryDialog = inject(EntryDialog);

  protected openEntry(): void {
    void this.entryDialog.open();
  }

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
  }
}
