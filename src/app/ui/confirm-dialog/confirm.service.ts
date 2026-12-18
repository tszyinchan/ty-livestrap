import { Dialog } from '@angular/cdk/dialog';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ZoneService } from '../../core/zone/zone.service';
import { ConfirmDialogData } from '../ui.model';
import { ConfirmDialog } from './confirm-dialog';
import { PublicConfirmDialog } from './public-confirm-dialog';

/** Promise-based confirm dialog built on CDK Dialog (focus trap, Esc to close). */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly dialog = inject(Dialog);
  private readonly zone = inject(ZoneService);

  /** Resolves `true` only when the user confirms. Esc and backdrop resolve `false`. */
  async confirm(data: ConfirmDialogData): Promise<boolean> {
    if (this.zone.isPublic()) {
      const ref = this.dialog.open<boolean, ConfirmDialogData, PublicConfirmDialog>(
        PublicConfirmDialog,
        {
          data,
          ariaLabel: data.title,
          backdropClass: 'public-backdrop',
          panelClass: 'public-dialog-panel',
        },
      );
      return (await firstValueFrom(ref.closed)) === true;
    }
    const ref = this.dialog.open<boolean, ConfirmDialogData, ConfirmDialog>(ConfirmDialog, {
      data,
      ariaLabel: data.title,
      backdropClass: 'aero-backdrop',
      panelClass: 'aero-dialog-panel',
    });
    return (await firstValueFrom(ref.closed)) === true;
  }
}
