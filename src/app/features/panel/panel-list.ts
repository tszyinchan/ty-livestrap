import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Window } from '../../ui/window/window';

@Component({
  selector: 'app-panel-list',
  imports: [Window],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-window title="Panel list">Placeholder</app-window>`,
})
export class PanelList {}
