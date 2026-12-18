import { Dialog, DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  Injectable,
  effect,
  inject,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { I18nSlot, I18nText } from '../../core/i18n/i18n-text';
import { Button } from '../../ui/button/button';
import { Window } from '../../ui/window/window';
import { EntryFlow } from './entry-flow';
import { SignInOptions } from './sign-in-options';

/** Opens the try-or-sign-in dialog. Esc and the backdrop close it. */
@Injectable({ providedIn: 'root' })
export class EntryDialog {
  private readonly dialog = inject(Dialog);
  private readonly transloco = inject(TranslocoService);

  async open(): Promise<void> {
    const ref = this.dialog.open<void, undefined, EntryDialogPanel>(EntryDialogPanel, {
      ariaLabel: this.transloco.translate('landing.entry.title'),
      backdropClass: 'aero-backdrop',
      panelClass: 'aero-dialog-panel',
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
    Window,
    Button,
    SignInOptions,
  ],
  templateUrl: './entry-dialog.html',
  styleUrl: './entry-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class EntryDialogPanel {
  private readonly ref = inject<DialogRef<void, EntryDialogPanel>>(DialogRef);
  protected readonly entry = inject(EntryFlow);
  protected readonly auth = inject(AuthService);

  constructor() {
    // Email-code sign-in, when enabled, finishes on this page. GitHub / Google leave it.
    effect(() => {
      if (!this.auth.ready() || !this.auth.isSignedIn() || this.auth.isGuest()) return;
      untracked(() => {
        this.ref.close();
        void this.entry.openWorkspace();
      });
    });
  }

  protected close(): void {
    this.ref.close();
  }

  protected async tryInstantly(): Promise<void> {
    this.ref.close();
    await this.entry.tryInstantly();
  }
}
