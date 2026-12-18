import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  EnvironmentProviders,
  inject,
  isDevMode,
  makeEnvironmentProviders,
  PLATFORM_ID,
  provideAppInitializer,
} from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import {
  provideTransloco,
  provideTranslocoMissingHandler,
  TranslocoService,
} from '@jsverse/transloco';
import { firstValueFrom, forkJoin } from 'rxjs';
import { SeoService } from '../seo/seo.service';
import { I18nLoader } from './i18n.loader';
import { AppLang, resolveInitialLang } from './language.util';
import { FallbackMissingHandler } from './missing-handler';

/** Transloco, the bundled loader, and a preload that finishes before first render. */
export function provideI18n(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideTransloco({
      config: {
        availableLangs: [AppLang.En, AppLang.ZhTw, AppLang.ZhHk, AppLang.ZhCn],
        defaultLang: AppLang.En,
        fallbackLang: AppLang.En,
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
        missingHandler: {
          useFallbackTranslation: false,
          logMissingKey: false,
        },
      },
      loader: I18nLoader,
    }),
    provideTranslocoMissingHandler(FallbackMissingHandler),
    provideAppInitializer(() => preloadTranslations()),
  ]);
}

function preloadTranslations(): Promise<void> {
  const transloco = inject(TranslocoService);
  const document = inject(DOCUMENT);
  const title = inject(Title);
  const meta = inject(Meta);
  const seo = inject(SeoService);
  const lang = isPlatformBrowser(inject(PLATFORM_ID)) ? resolveInitialLang() : AppLang.En;
  document.documentElement.lang = lang;
  const loads = [transloco.load(lang)];
  if (lang !== AppLang.En) loads.push(transloco.load(AppLang.En));
  return firstValueFrom(forkJoin(loads)).then(() => {
    transloco.setActiveLang(lang);
    applyRouteText(document, title, meta, transloco);
    seo.start();
  });
}

/** Tab title (and the landing description) before the first paint. */
function applyRouteText(
  document: Document,
  title: Title,
  meta: Meta,
  transloco: TranslocoService,
): void {
  const path = document.location.pathname;
  if (path === '/' || path === '') {
    title.setTitle(transloco.translate('landing.meta.title'));
    meta.updateTag({
      name: 'description',
      content: transloco.translate<string>('landing.meta.description'),
    });
    return;
  }
  if (path === '/privacy') {
    title.setTitle(transloco.translate('legal.privacyTitle'));
    return;
  }
  if (path === '/terms') {
    title.setTitle(transloco.translate('legal.termsTitle'));
    return;
  }
  if (path === '/development-log') {
    title.setTitle(transloco.translate('developmentLog.metaTitle'));
  }
}
