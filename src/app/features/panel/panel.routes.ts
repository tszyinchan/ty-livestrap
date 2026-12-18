import { CanDeactivateFn, Routes } from '@angular/router';
import { HasUnsavedChanges, unsavedChangesGuard } from '../../core/guards/unsaved-changes.guard';
import { isSamePackageUrl } from '../../core/livestrap/livestrap.util';

/** Moving between the Panel and its Layer desk stays on one package, so no prompt. */
const packageUnsavedGuard: CanDeactivateFn<HasUnsavedChanges> = (
  component,
  currentRoute,
  currentState,
  nextState,
) => {
  if (isSamePackageUrl(currentState.url, nextState.url)) return true;
  return unsavedChangesGuard(component, currentRoute, currentState, nextState);
};

const layerDeskRoute = {
  path: 'layer/:layerId',
  loadComponent: () => import('./layer-desk').then((m) => m.LayerDesk),
};

/**
 * `/panel` (package list), `/panel/:id`, `/panel/:id/layer/:layerId`.
 * A new package is named and saved from the list, then opened here.
 * The Layer desk is a child of the Panel, so it renders inside the Panel's desk area.
 * AeroShell wraps these pages so Public routes never load Panel CSS.
 */
export const PANEL_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('../../ui/aero/aero-shell').then((m) => m.AeroShell),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./panel-list').then((m) => m.PanelList),
      },
      {
        path: 'new',
        redirectTo: '/panel',
        pathMatch: 'full',
      },
      {
        path: ':id',
        loadComponent: () => import('./panel-edit').then((m) => m.PanelEdit),
        canDeactivate: [packageUnsavedGuard],
        children: [layerDeskRoute],
      },
    ],
  },
];
