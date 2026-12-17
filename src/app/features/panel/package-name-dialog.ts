import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Injectable, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { LivestrapService } from '../../core/livestrap/livestrap.service';
import { Button } from '../../ui/button/button';
import { TextInput } from '../../ui/input/input';
import { Window } from '../../ui/window/window';

/** Asks for a package name. Esc, backdrop, and Cancel resolve `null`. */
@Injectable({ providedIn: 'root' })
export class PackageNameDialog {
  private readonly dialog = inject(Dialog);
  private readonly transloco = inject(TranslocoService);

  async ask(): Promise<string | null> {
    const ref = this.dialog.open<string | null, undefined, PackageNameDialogPanel>(
      PackageNameDialogPanel,
      {
        ariaLabel: this.transloco.translate('panel.dialog.newPackage'),
        backdropClass: 'aero-backdrop',
        panelClass: 'aero-dialog-panel',
        autoFocus: 'first-tabbable',
      },
    );
    const name = (await firstValueFrom(ref.closed))?.trim() ?? '';
    return name.length > 0 ? name : null;
  }
}

@Component({
  selector: 'app-package-name-dialog',
  imports: [FormsModule, TranslocoDirective, Window, Button, TextInput],
  templateUrl: './package-name-dialog.html',
  styleUrl: './package-name-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class PackageNameDialogPanel {
  private readonly ref = inject<DialogRef<string | null, PackageNameDialogPanel>>(DialogRef);
  private readonly livestrap = inject(LivestrapService);

  protected readonly name = signal('');
  protected readonly duplicate = computed(() => this.livestrap.isPackageNameTaken(this.name()));

  protected cancel(): void {
    this.ref.close(null);
  }

  protected create(): void {
    const name = this.name().trim();
    if (!name || this.duplicate()) return;
    this.ref.close(name);
  }
}
