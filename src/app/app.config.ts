import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideClientHydration } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideI18n } from './core/i18n/i18n.providers';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideClientHydration(),
    provideI18n(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      // Anchors (header and footer) scroll to the section. Other forward
      // navigations, including Privacy, Terms, and Development log, open at the top.
      // Back and forward restore the position you left.
      // html { scroll-behavior: smooth } in the Aero shell animates both.
      withInMemoryScrolling({
        scrollPositionRestoration: 'enabled',
        anchorScrolling: 'enabled',
      }),
    ),
  ],
};
