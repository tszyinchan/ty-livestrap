import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-panel-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<h1>Panel list</h1>`,
})
export class PanelList {}
