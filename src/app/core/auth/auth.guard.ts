import { toObservable } from '@angular/core/rxjs-interop';
import { inject } from '@angular/core';
import { Router, UrlTree } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Lets anyone with a session through (guest or registered). Visitors without
 * a session go to the landing page, where they can start as a guest or sign in.
 * The overlay route does not use this guard.
 */
export const authGuard = async (): Promise<boolean | UrlTree> => {
  const auth = inject(AuthService);
  const router = inject(Router);
  // Wait for the stored session to be read, so a reload does not bounce.
  await firstValueFrom(toObservable(auth.ready).pipe(filter((ready) => ready)));
  return auth.isSignedIn() ? true : router.createUrlTree(['/']);
};
