import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Window } from '../../ui/window/window';

@Component({
  selector: 'app-panel-edit',
  imports: [Window],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-window title="Panel">Package {{ id() }}</app-window>`,
})
export class PanelEdit {
  /** Bound from the `:id` route param. */
  readonly id = input.required<string>();
}
