import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Window } from '../../ui/window/window';

@Component({
  selector: 'app-layer-desk',
  imports: [Window],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-window title="Layer desk"
    >Layer {{ layerId() }} of package {{ id() }}</app-window
  >`,
})
export class LayerDesk {
  /** Bound from the `:id` route param. */
  readonly id = input.required<string>();
  /** Bound from the `:layerId` route param. */
  readonly layerId = input.required<string>();
}
