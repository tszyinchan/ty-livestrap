import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { ConfirmService } from '../../ui/confirm-dialog/confirm.service';

export interface HasUnsavedChanges {
  isDirty: () => boolean;
}

export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) => {
  if (component.isDirty && component.isDirty()) {
    const transloco = inject(TranslocoService);
    return inject(ConfirmService).confirm({
      title: transloco.translate('panel.confirm.unsaved'),
      message: transloco.translate('panel.confirm.unsavedMessage'),
      confirmLabel: transloco.translate('panel.confirm.leave'),
    });
  }
  return true;
};
