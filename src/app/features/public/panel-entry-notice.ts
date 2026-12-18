import { DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { ZoneService } from '../../core/zone/zone.service';
import { PublicZone } from './public-zone';

/**
 * Public-styled notice shown before a narrow viewport enters the Panel.
 * Loads Public overlay CSS so a direct `/panel` load is not unstyled.
 */
@Component({
  selector: 'app-panel-entry-notice',
  imports: [TranslocoDirective, PublicZone],
  templateUrl: './panel-entry-notice.html',
  styleUrl: './panel-entry-notice.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelEntryNotice implements OnInit, OnDestroy {
  private readonly ref = inject<DialogRef<boolean, PanelEntryNotice>>(DialogRef);
  private readonly zone = inject(ZoneService);
  private claimedPublicZone = false;

  ngOnInit(): void {
    if (this.zone.isPublic()) return;
    this.zone.enterPublic();
    this.claimedPublicZone = true;
  }

  ngOnDestroy(): void {
    if (this.claimedPublicZone) this.zone.leavePublic();
  }

  protected continueAnyway(): void {
    this.ref.close(true);
  }

  protected goBack(): void {
    this.ref.close(false);
  }
}
