import { EnvironmentInjector, inject, runInInjectionContext } from '@angular/core';
import { CanActivateFn, Routes } from '@angular/router';

/**
 * Loads the guard (and Supabase with it) only when a guarded route is visited,
 * so the initial bundle stays small.
 */
const lazyAuthGuard: CanActivateFn = async () => {
  const injector = inject(EnvironmentInjector);
  const { authGuard } = await import('./core/auth/auth.guard');
  return runInInjectionContext(injector, () => authGuard());
};

/**
 * Route map (see docs/PROJECT-PLAN.md section 7).
 * Every route is lazy. Screens with the Aero look are children of AeroShell.
 * The overlay route (`o/:token`) is outside the shell: no shell, no auth
 * guard, and it must never load Aero UI styles.
 */
export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./ui/aero/aero-shell').then((m) => m.AeroShell),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./features/landing/landing').then((m) => m.Landing),
      },
      {
        path: 'panel',
        // Guests and registered users. Visitors without a session go to the landing page.
        canActivate: [lazyAuthGuard],
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () => import('./features/panel/panel-list').then((m) => m.PanelList),
          },
          {
            path: ':id',
            children: [
              {
                path: '',
                pathMatch: 'full',
                loadComponent: () => import('./features/panel/panel-edit').then((m) => m.PanelEdit),
              },
              {
                path: 'layer/:layerId',
                loadComponent: () => import('./features/panel/layer-desk').then((m) => m.LayerDesk),
              },
            ],
          },
        ],
      },
      {
        // Dev-only page for judging the Aero look and testing blur performance.
        path: 'dev/kitchen-sink',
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
