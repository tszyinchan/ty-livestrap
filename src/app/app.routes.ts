import { EnvironmentInjector, inject, runInInjectionContext } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { environment } from '../environments/environment';

/**
 * Loads the guard (and Supabase with it) only when a guarded route is visited,
 * so the initial bundle stays small.
 */
const lazyAuthGuard: CanActivateFn = async () => {
  const injector = inject(EnvironmentInjector);
  const { authGuard } = await import('./core/auth/auth.guard');
  return runInInjectionContext(injector, () => authGuard());
};

const lazyPanelCrossingGuard: CanActivateFn = async () => {
  const injector = inject(EnvironmentInjector);
  const { panelCrossingGuard } = await import('./core/guards/panel-crossing.guard');
  return runInInjectionContext(injector, () => panelCrossingGuard());
};

/**
 * Route map (see docs/PROJECT-PLAN.md section 7).
 * Every route is lazy. Public pages use PublicShell, including `/account`.
 * Panel pages use AeroShell.
 * The overlay route (`o/:token`) is outside both shells: no auth guard, and it
 * must never load Public or Aero UI styles.
 */
export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/public/public-shell').then((m) => m.PublicShell),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./features/landing/landing').then((m) => m.Landing),
      },
      {
        path: 'privacy',
        loadComponent: () => import('./features/legal/privacy').then((m) => m.Privacy),
      },
      {
        path: 'terms',
        loadComponent: () => import('./features/legal/terms').then((m) => m.Terms),
      },
      {
        path: 'development-log',
        loadComponent: () =>
          import('./features/development-log/development-log').then((m) => m.DevelopmentLog),
      },
      {
        path: 'account',
        canActivate: [lazyAuthGuard],
        loadComponent: () => import('./features/account/account').then((m) => m.Account),
      },
    ],
  },
  {
    path: 'panel',
    // Guests and registered users. Visitors without a session go to the landing page.
    canActivate: [lazyAuthGuard, lazyPanelCrossingGuard],
    loadChildren: () => import('./features/panel/panel.routes').then((m) => m.PANEL_ROUTES),
  },
  {
    // Local only. Hosted builds omit environment.devTools and send this path home.
    path: 'dev/kitchen-sink',
    canActivate: [() => (environment.devTools ? true : inject(Router).createUrlTree(['/']))],
    loadComponent: () => import('./ui/aero/aero-shell').then((m) => m.AeroShell),
    children: [
      {
        path: '',
        loadComponent: () => import('./features/dev/kitchen-sink').then((m) => m.KitchenSink),
      },
    ],
  },
  {
    path: 'o/:token',
    loadComponent: () => import('./features/overlay/overlay').then((m) => m.Overlay),
  },
  { path: '**', redirectTo: '' },
];
