import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '../../ui/button/button';
import { Window } from '../../ui/window/window';

@Component({
  selector: 'app-landing',
  imports: [RouterLink, Button, Window],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-window title="LiveStrap">
      <p>Broadcast-style lower thirds, subtitles and tickers for OBS.</p>
      <a appBtn variant="primary" routerLink="/panel">Open Panel</a>
      <a appBtn routerLink="/dev/kitchen-sink">Kitchen sink</a>
    </app-window>
  `,
})
export class Landing {}
