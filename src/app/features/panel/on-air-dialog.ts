import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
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
  imports: [Button, Icon, Segmented, OutputFrame],
  templateUrl: './on-air-dialog.html',
  styleUrl: './on-air-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OnAirDialog {
  readonly data = inject<OnAirDialogData>(DIALOG_DATA);
  readonly livestrap = inject(LivestrapService);
  private readonly ref = inject(DialogRef<void, OnAirDialog>);

  readonly backdrops = PreviewBackdrop;
  readonly backdropOptions: readonly SegmentedOption<PreviewBackdrop>[] = [
    { value: PreviewBackdrop.Checkerboard, label: 'Alpha' },
    { value: PreviewBackdrop.Dim, label: 'Dim' },
  ];

  close(): void {
    this.ref.close();
  }
}
