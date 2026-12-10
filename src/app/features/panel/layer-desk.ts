import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-layer-desk',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<h1>Layer {{ layerId() }} of panel {{ id() }}</h1>`,
})
export class LayerDesk {
  /** Bound from the `:id` route param. */
  readonly id = input.required<string>();
  /** Bound from the `:layerId` route param. */
  readonly layerId = input.required<string>();
}
