import { toObservable } from '@angular/core/rxjs-interop';
import { inject } from '@angular/core';
import { Router, UrlTree } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Lets anyone with a session through (guest or registered). Visitors without
 * a session go to the landing page, where they can try the product or sign in.
 * The overlay route does not use this guard.
 */
export const authGuard = async (): Promise<boolean | UrlTree> => {
  const auth = inject(AuthService);
  const router = inject(Router);
  // Wait for the stored session to be read, so a reload does not bounce.
  await firstValueFrom(toObservable(auth.ready).pipe(filter((ready) => ready)));
  if (auth.isSignedIn()) return true;
  // A GitHub / Google return can reach `/account` before the guest session is
  // restored. Sending that visit to `/` is the landing-page flash.
  if (auth.holdAccountDuringCallback()) return true;
  return router.createUrlTree(['/']);
};
