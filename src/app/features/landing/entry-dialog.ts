import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Injectable, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { I18nSlot, I18nText } from '../../core/i18n/i18n-text';
import { PanelCrossing } from '../../core/panel-crossing/panel-crossing.service';
import { Icon } from '../../ui/icon/icon';
import { EntryFlow } from './entry-flow';
import { SignInOptions } from './sign-in-options';

/** Opens the sign-in or guest dialog. Esc, the backdrop, and the close button close it. */
@Injectable({ providedIn: 'root' })
export class EntryDialog {
  private readonly dialog = inject(Dialog);
  private readonly transloco = inject(TranslocoService);
  private readonly crossing = inject(PanelCrossing);

  async open(): Promise<void> {
    if (!(await this.crossing.allowSignInCrossing())) return;
    const ref = this.dialog.open<void, undefined, EntryDialogPanel>(EntryDialogPanel, {
      ariaLabel: this.transloco.translate('landing.entry.title'),
      backdropClass: 'public-backdrop',
      panelClass: 'public-dialog-panel',
      autoFocus: 'first-tabbable',
    });
    await firstValueFrom(ref.closed);
  }
}

@Component({
  selector: 'app-entry-dialog',
  imports: [
    RouterLink,
    TranslocoDirective,
    TranslocoPipe,
    I18nText,
    I18nSlot,
    Icon,
    SignInOptions,
  ],
  templateUrl: './entry-dialog.html',
  styleUrl: './entry-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class EntryDialogPanel {
  private readonly ref = inject<DialogRef<void, EntryDialogPanel>>(DialogRef);
  private readonly crossing = inject(PanelCrossing);
  protected readonly entry = inject(EntryFlow);
  protected readonly auth = inject(AuthService);

  protected close(): void {
    this.ref.close();
  }

  protected async continueAsGuest(): Promise<void> {
    this.crossing.rememberSameFlow();
    this.ref.close();
    const entered = await this.entry.tryInstantly();
    if (!entered) this.crossing.forgetSameFlow();
  }
}
