import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LanguageService } from '../../core/i18n/language.service';
import { AppLang, LANGUAGE_OPTIONS } from '../../core/i18n/language.util';

/** Compact language menu for the landing header. Names are endonyms. */
@Component({
  selector: 'app-language-switcher',
  imports: [TranslocoPipe],
  templateUrl: './language-switcher.html',
  styleUrl: './language-switcher.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LanguageSwitcher {
  private readonly language = inject(LanguageService);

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
