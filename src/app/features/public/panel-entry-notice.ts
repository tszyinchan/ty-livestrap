import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import {
  PanelEntryNoticeData,
  PanelEntryNoticeResult,
  PanelNoticeContinue,
} from '../../core/panel-crossing/panel-crossing.model';
import { ZoneService } from '../../core/zone/zone.service';
import { Icon } from '../../ui/icon/icon';
import { PublicZone } from './public-zone';

/**
 * Public-styled notice shown before a narrow viewport crosses into the Panel.
 * Loads Public overlay CSS so a direct `/panel` load is not unstyled.
 */
@Component({
  selector: 'app-panel-entry-notice',
  imports: [TranslocoDirective, PublicZone, Icon],
  templateUrl: './panel-entry-notice.html',
  styleUrl: './panel-entry-notice.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelEntryNotice implements OnInit, OnDestroy {
  private readonly ref =
    inject<DialogRef<PanelEntryNoticeResult, PanelEntryNotice>>(DialogRef);
  private readonly data = inject<PanelEntryNoticeData>(DIALOG_DATA);
  private readonly zone = inject(ZoneService);
  private claimedPublicZone = false;

  protected readonly remember = signal(false);
  protected readonly continueKey =
    this.data.continueKind === PanelNoticeContinue.SignIn
      ? 'landing.panelNotice.continueSignIn'
      : 'landing.panelNotice.enterPanel';

  ngOnInit(): void {
    if (this.zone.isPublic()) return;
    this.zone.enterPublic();
    this.claimedPublicZone = true;
  }

  ngOnDestroy(): void {
    if (this.claimedPublicZone) this.zone.leavePublic();
  }

  protected toggleRemember(): void {
    this.remember.update((checked) => !checked);
  }

  protected continueAnyway(): void {
    this.ref.close({ continued: true, remember: this.remember() });
  }

  protected goBack(): void {
    this.ref.close({ continued: false, remember: false });
  }
}
