import { Routes } from '@angular/router';

/**
 * Route map (see docs/PROJECT-PLAN.md section 7).
 * Every route is lazy. The overlay route (`o/:token`) has no shell and no auth
 * guard, and it must never load Aero UI styles.
 */
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/landing/landing').then((m) => m.Landing),
  },
  {
    path: 'panel',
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
    path: 'o/:token',
    loadComponent: () => import('./features/overlay/overlay').then((m) => m.Overlay),
  },
  { path: '**', redirectTo: '' },
];
