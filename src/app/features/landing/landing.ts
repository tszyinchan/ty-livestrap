import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>LiveStrap</h1>
    <p>Broadcast-style lower thirds, subtitles and tickers for OBS.</p>
    <a routerLink="/panel">Open Panel</a>
  `,
})
export class Landing {}
