import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';
import { Spinner } from '../spinner/spinner';
import { ButtonVariant } from '../ui.model';

/**
 * The one styled button. Use it as an attribute on a native element:
 * `<button appBtn variant="primary">` or `<a appBtn routerLink="...">`.
 */
@Component({
  // Attribute selector on purpose: the host stays a real <button> or <a>.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'button[appBtn], a[appBtn]',
  imports: [Spinner],
  templateUrl: './button.html',
  styleUrl: './button.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-variant]': 'variant()',
    '[class.icon-only]': 'iconOnly()',
    '[attr.aria-busy]': 'loading() ? true : null',
  },
})
export class Button {
  readonly variant = input<ButtonVariant>('default');
  /** Square button for a single icon. Give it an aria-label. */
  readonly iconOnly = input(false, { transform: booleanAttribute });
  /** Shows a spinner. The caller should also disable the button. */
  readonly loading = input(false, { transform: booleanAttribute });
}
