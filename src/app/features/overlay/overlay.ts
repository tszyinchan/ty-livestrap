import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span hidden>{{ token() }}</span>`,
})
export class Overlay {
  /** Bound from the `:token` route param. */
  readonly token = input.required<string>();
}
