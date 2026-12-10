import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-panel-edit',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<h1>Panel {{ id() }}</h1>`,
})
export class PanelEdit {
  /** Bound from the `:id` route param. */
  readonly id = input.required<string>();
}
