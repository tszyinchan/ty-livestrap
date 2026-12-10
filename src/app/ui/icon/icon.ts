import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconName, IconSize } from '../ui.model';

/**
 * Own minimal stroke icon set (24x24 grid). Add a name to `IconName` in
 * ui.model.ts and its path data here. No icon library is installed.
 */
const ICON_PATHS: Record<IconName, readonly string[]> = {
  close: ['M6 6l12 12', 'M18 6L6 18'],
  check: ['M5 12.5l4.5 4.5L19 7'],
  plus: ['M12 5v14', 'M5 12h14'],
  'chevron-down': ['M6 9l6 6 6-6'],
  info: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 11v5', 'M12 7.5h.01'],
  'check-circle': ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M8 12.5l3 3 5-6'],
  alert: ['M12 3.5l9.5 16.5h-19z', 'M12 10v4.5', 'M12 17.5h.01'],
  play: ['M7 4.5v15l12-7.5z'],
  trash: ['M4 7h16', 'M9 7V4.5h6V7', 'M6.5 7l1 13h9l1-13', 'M10 11v6', 'M14 11v6'],
};

@Component({
  selector: 'app-icon',
  templateUrl: './icon.html',
  styleUrl: './icon.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-size]': 'size()' },
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input<IconSize>('md');

  protected readonly paths = computed(() => ICON_PATHS[this.name()]);
}
