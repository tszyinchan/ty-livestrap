import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { NotificationService } from '../notification/notification.service';
import { AppLang, LANGUAGE_STORAGE_KEY, isAppLang } from './language.util';

/** Active language, the saved choice, and the document language. */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly transloco = inject(TranslocoService);
  private readonly document = inject(DOCUMENT);
  private readonly notifications = inject(NotificationService);
  private request = 0;

  readonly current = computed(() => {
    const lang = this.transloco.activeLang();
    return isAppLang(lang) ? lang : AppLang.En;
  });

  /** Loads the language, then swaps. The page does not reload. */
  use(lang: AppLang): void {
    if (!isAppLang(lang) || lang === this.transloco.getActiveLang()) return;
    const request = ++this.request;
    void firstValueFrom(this.transloco.load(lang))
      .then(() => {
        if (request !== this.request) return;
        this.remember(lang);
        this.document.documentElement.lang = lang;
        this.transloco.setActiveLang(lang);
      })
      .catch((error: unknown) => {
        if (request !== this.request) return;
        this.notifications.handleError(
          this.transloco.translate('common.languageChangeFailed'),
          error,
        );
      });
  }

  private remember(lang: AppLang): void {
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // A blocked storage write still leaves the language active for this visit.
    }
  }
}
