import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { SpinnerSize } from '../ui.model';

/** CSS-only busy indicator. */
@Component({
  selector: 'app-spinner',
  templateUrl: './spinner.html',
  styleUrl: './spinner.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'status',
    'aria-label': 'Loading',
    '[attr.data-size]': 'size()',
  },
})
export class Spinner {
  readonly size = input<SpinnerSize>('md');
}
