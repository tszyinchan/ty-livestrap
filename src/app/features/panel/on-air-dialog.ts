import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { PreviewBackdrop } from '../../core/livestrap/livestrap.constants';
import { LivestrapService } from '../../core/livestrap/livestrap.service';
import { OutputFrame } from '../../core/livestrap/output-frame';
import { Button } from '../../ui/button/button';
import { Icon } from '../../ui/icon/icon';
import { Segmented } from '../../ui/segmented/segmented';
import { SegmentedOption } from '../../ui/ui.model';

export interface OnAirDialogData {
  token: string;
  packageName: string;
}

/** Enlarged Package On air monitor (same live overlay iframe). */
@Component({
  selector: 'app-on-air-dialog',
  imports: [TranslocoDirective, Button, Icon, Segmented, OutputFrame],
  templateUrl: './on-air-dialog.html',
  styleUrl: './on-air-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OnAirDialog {
  readonly data = inject<OnAirDialogData>(DIALOG_DATA);
  readonly livestrap = inject(LivestrapService);
  private readonly ref = inject(DialogRef<void, OnAirDialog>);
  private readonly transloco = inject(TranslocoService);

  readonly backdrops = PreviewBackdrop;
  readonly backdropOptions = computed((): readonly SegmentedOption<PreviewBackdrop>[] => {
    this.transloco.activeLang();
    return [
      { value: PreviewBackdrop.Checkerboard, label: this.transloco.translate('panel.edit.alpha') },
      { value: PreviewBackdrop.Dim, label: this.transloco.translate('panel.edit.dim') },
    ];
  });

  close(): void {
    this.ref.close();
  }
}
