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
 * `/panel` (package list), `/panel/new`, `/panel/:id`, `/panel/:id/layer/:layerId`.
 * The Layer desk is a child of the Panel, so it renders inside the Panel's desk area.
 */
export const PANEL_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./panel-list').then((m) => m.PanelList),
  },
  {
    path: 'new',
    loadComponent: () => import('./panel-edit').then((m) => m.PanelEdit),
    canDeactivate: [packageUnsavedGuard],
    children: [layerDeskRoute],
  },
  {
    path: ':id',
    loadComponent: () => import('./panel-edit').then((m) => m.PanelEdit),
    canDeactivate: [packageUnsavedGuard],
    children: [layerDeskRoute],
  },
];
