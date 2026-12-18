import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * Public pages are prerendered at build time. Panel, overlay, and the local
 * kitchen-sink stay in the browser so hosting does not need a server runtime.
 */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'privacy', renderMode: RenderMode.Prerender },
  { path: 'terms', renderMode: RenderMode.Prerender },
  { path: 'development-log', renderMode: RenderMode.Prerender },
  { path: 'account', renderMode: RenderMode.Client },
  { path: 'panel', renderMode: RenderMode.Client },
  { path: 'panel/**', renderMode: RenderMode.Client },
  { path: 'o/:token', renderMode: RenderMode.Client },
  { path: 'dev/kitchen-sink', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Client },
];
