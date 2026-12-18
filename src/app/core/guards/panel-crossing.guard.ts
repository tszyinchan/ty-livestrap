import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { Router, UrlTree } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { PanelCrossing } from '../panel-crossing/panel-crossing.service';

/**
 * Stops a narrow viewport before the Panel is shown, unless this browser
 * already acknowledged the notice or this crossing already continued it.
 * Visitors without a session are left to the auth guard. Overlay and
 * in-Panel moves never use this.
 */
export const panelCrossingGuard = async (): Promise<boolean | UrlTree> => {
  // inject() must run before the first await: the injection context ends there.
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return true;
  const auth = inject(AuthService);
  const crossing = inject(PanelCrossing);
  const router = inject(Router);
  await firstValueFrom(toObservable(auth.ready).pipe(filter((ready) => ready)));
  if (!auth.isSignedIn()) return true;
  if (await crossing.allowPanelEntry()) return true;
  return router.parseUrl(crossing.backUrl());
};
