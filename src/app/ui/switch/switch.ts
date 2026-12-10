import { ChangeDetectionStrategy, Component, booleanAttribute, input, model } from '@angular/core';

/** On/off switch. Two-way bind with `[(checked)]="flag"`. Content is the label. */
@Component({
  selector: 'app-switch',
  templateUrl: './switch.html',
  styleUrl: './switch.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Switch {
  readonly checked = model(false);
  readonly disabled = input(false, { transform: booleanAttribute });

  protected toggle(): void {
    this.checked.update((value) => !value);
  }
}
