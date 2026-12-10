import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { SegmentedOption } from '../ui.model';

/**
 * Segmented toggle (exactly one option selected).
 * Two-way bind with `[(value)]="selected"`.
 */
@Component({
  selector: 'app-segmented',
  templateUrl: './segmented.html',
  styleUrl: './segmented.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Segmented<T extends string | number> {
  readonly options = input.required<readonly SegmentedOption<T>[]>();
  readonly value = model.required<T>();
  /** Accessible name of the group. */
  readonly label = input.required<string>();

  protected select(option: SegmentedOption<T>): void {
    if (!option.disabled) {
      this.value.set(option.value);
    }
  }
}
