import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { Router, UrlTree } from '@angular/router';
import { PanelCrossing } from '../panel-crossing/panel-crossing.service';

/**
 * Stops a narrow viewport before the Panel is shown, unless this browser
 * already acknowledged the notice. Overlay and in-Panel moves never use this.
 */
export const panelCrossingGuard = async (): Promise<boolean | UrlTree> => {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return true;
  const crossing = inject(PanelCrossing);
  const router = inject(Router);
  if (await crossing.allowPanelEntry()) return true;
  return router.parseUrl(crossing.backUrl());
};
