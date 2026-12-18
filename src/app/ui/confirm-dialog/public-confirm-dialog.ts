import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ConfirmDialogData } from '../ui.model';

/** Public-zone confirm. Opened through ConfirmService. */
@Component({
  selector: 'app-public-confirm-dialog',
  imports: [TranslocoPipe],
  templateUrl: './public-confirm-dialog.html',
  styleUrl: './public-confirm-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicConfirmDialog {
  protected readonly data = inject<ConfirmDialogData>(DIALOG_DATA);
  private readonly ref = inject<DialogRef<boolean, PublicConfirmDialog>>(DialogRef);

  protected confirm(): void {
    this.ref.close(true);
  }

  protected cancel(): void {
    this.ref.close(false);
  }
}
