import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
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
  templateUrl: './anchor-grid.html',
  styleUrl: './anchor-grid.scss',
})
export class AnchorGrid {
  readonly value = input.required<Anchor>();
  readonly label = input('Anchor');
  readonly picked = output<Anchor>();

  readonly anchors = ANCHOR_GRID_OPTIONS;
  readonly mark = ANCHOR_MARK;

  pick(anchor: Anchor): void {
    if (anchor !== this.value()) this.picked.emit(anchor);
  }
}
