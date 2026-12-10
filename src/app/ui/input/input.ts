import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';

/**
 * Styles a native text input: `<input appInput [(ngModel)]="value" />`.
 * It adds no behavior, so ngModel, `type` and `disabled` work as usual.
 */
@Component({
  // Attribute selector on purpose: the host stays a real <input>.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'input[appInput]',
  template: '',
  styleUrl: './input.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.invalid]': 'invalid()',
    '[attr.aria-invalid]': 'invalid() ? true : null',
  },
})
export class TextInput {
  readonly invalid = input(false, { transform: booleanAttribute });
}
