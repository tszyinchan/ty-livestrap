import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Window panel: a glass title bar over a solid body.
 * Content marked with the `windowActions` attribute is placed on the right
 * side of the title bar (for example small icon buttons).
 */
@Component({
  selector: 'app-window',
  templateUrl: './window.html',
  styleUrl: './window.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Window {
  readonly title = input.required<string>();
}
