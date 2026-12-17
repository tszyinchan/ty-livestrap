import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LanguageService } from '../../core/i18n/language.service';
import { AppLang, LANGUAGE_OPTIONS } from '../../core/i18n/language.util';
import { Icon } from '../icon/icon';

/** Labeled button in the Panel. Globe and caret on the public pages. */
export const LanguageSwitcherLook = {
  Button: 'button',
  Plain: 'plain',
} as const;

export type LanguageSwitcherLook = (typeof LanguageSwitcherLook)[keyof typeof LanguageSwitcherLook];

/** Compact language menu. Names are endonyms. */
@Component({
  selector: 'app-language-switcher',
  imports: [TranslocoPipe, Icon],
  templateUrl: './language-switcher.html',
  styleUrl: './language-switcher.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LanguageSwitcher {
  private readonly language = inject(LanguageService);

  readonly look = input<LanguageSwitcherLook>(LanguageSwitcherLook.Button);

  protected readonly looks = LanguageSwitcherLook;
  protected readonly options = LANGUAGE_OPTIONS;
  protected readonly open = signal(false);
  protected readonly current = computed(() => {
    const id = this.language.current();
    return this.options.find((option) => option.id === id) ?? this.options[0];
  });

  protected toggle(): void {
    this.open.update((open) => !open);
  }

  protected choose(lang: AppLang): void {
    this.open.set(false);
    this.language.use(lang);
  }

  protected close(): void {
    this.open.set(false);
  }

  /** Keep the menu open while the pointer moves from the button onto an option. */
  protected holdFocus(event: Event): void {
    event.preventDefault();
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    const host = event.currentTarget;
    if (host instanceof HTMLElement && next instanceof Node && host.contains(next)) return;
    this.open.set(false);
  }
}
