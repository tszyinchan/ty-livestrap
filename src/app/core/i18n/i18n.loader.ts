import { Injectable } from '@angular/core';
import { Translation, TranslocoLoader } from '@jsverse/transloco';
import { AppLang } from './language.util';

/**
 * Bundles each language JSON with a dynamic import. The files live in
 * src/assets/i18n and are not copied to the public output, so the browser
 * never fetches them over HTTP.
 */
@Injectable({ providedIn: 'root' })
export class I18nLoader implements TranslocoLoader {
  getTranslation(lang: string): Promise<Translation> {
    switch (lang) {
      case AppLang.ZhTw:
        return import('../../../assets/i18n/zh-TW.json').then(takeTranslation);
      case AppLang.ZhHk:
        return import('../../../assets/i18n/zh-HK.json').then(takeTranslation);
      case AppLang.ZhCn:
        return import('../../../assets/i18n/zh-CN.json').then(takeTranslation);
      default:
        return import('../../../assets/i18n/en.json').then(takeTranslation);
    }
  }
}

function takeTranslation(module: { default: Translation }): Translation {
  return module.default;
}
