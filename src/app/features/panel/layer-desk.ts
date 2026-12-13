import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Window } from '../../ui/window/window';

/**
 * Placeholder until the Layer desk is ported. Renders inside the Panel's desk
 * outlet at `/panel/:id/layer/:layerId` (and `/panel/new/layer/:layerId`).
 */
@Component({
  selector: 'app-layer-desk',
  imports: [Window],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-window title="Layer desk">Layer {{ layerId() }}</app-window>`,
})
export class LayerDesk {
  /** Bound from the `:layerId` route param. */
  readonly layerId = input.required<string>();
}
