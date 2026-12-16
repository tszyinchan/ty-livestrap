import { isDevMode, inject, Injectable, Injector } from '@angular/core';
import { TranslocoMissingHandler, TranslocoMissingHandlerData, TranslocoService } from '@jsverse/transloco';
import { AppLang } from './language.util';

/**
 * Missing keys use the English string. In development, each miss logs once.
 * Production builds stay quiet. `useFallbackTranslation` stays off so this
 * handler, not Transloco's silent fallback, owns both steps.
 */
@Injectable()
export class FallbackMissingHandler implements TranslocoMissingHandler {
  private readonly injector = inject(Injector);
  private resolving = false;

  handle(
    key: string,
    _data: TranslocoMissingHandlerData,
    params?: Parameters<TranslocoMissingHandler['handle']>[2],
  ): string {
    if (this.resolving) return key;
    if (isDevMode()) {
      // Documented exception: Transloco only reports a missing key here, and only in development.
      // eslint-disable-next-line no-console
      console.warn(`Missing translation for '${key}'`);
    }
    const transloco = this.injector.get(TranslocoService);
    if (transloco.getActiveLang() === AppLang.En) return key;
    this.resolving = true;
    try {
      return transloco.translate(key, params, AppLang.En);
    } finally {
      this.resolving = false;
    }
  }
}
