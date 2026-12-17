import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { anchorKey } from '../../core/i18n/panel-labels';
import { ANCHOR_GRID_OPTIONS, Anchor } from '../../core/livestrap/livestrap.constants';

/** Nine Stage corners. The cell position is the anchor; stored values stay `Anchor`. */
const ANCHOR_MARK: Record<Anchor, string> = {
  [Anchor.TopLeft]: '↖',
  [Anchor.TopCenter]: '↑',
  [Anchor.TopRight]: '↗',
  [Anchor.CenterLeft]: '←',
  [Anchor.Center]: '●',
  [Anchor.CenterRight]: '→',
  [Anchor.BottomLeft]: '↙',
  [Anchor.BottomCenter]: '↓',
  [Anchor.BottomRight]: '↘',
};

@Component({
  selector: 'app-anchor-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoDirective],
  templateUrl: './anchor-grid.html',
  styleUrl: './anchor-grid.scss',
})
export class AnchorGrid {
  private readonly transloco = inject(TranslocoService);
  readonly value = input.required<Anchor>();
  readonly label = input('Anchor');
  readonly picked = output<Anchor>();

  readonly anchors = ANCHOR_GRID_OPTIONS;
  readonly mark = ANCHOR_MARK;

  cellLabel(anchor: Anchor): string {
    this.transloco.activeLang();
    return this.transloco.translate(anchorKey(anchor));
  }

  pick(anchor: Anchor): void {
    if (anchor !== this.value()) this.picked.emit(anchor);
  }
}
