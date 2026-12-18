/** `<html>` class while a Public page is open. Overlay never sets this. */
export const PUBLIC_ZONE_CLASS = 'ls-zone-public';

/** `<html>` class while the Panel or kitchen-sink is open. Overlay never sets this. */
export const PANEL_ZONE_CLASS = 'ls-zone-panel';

/**
 * Viewport width at or below this value is treated as narrow when entering
 * the Panel. The Panel layout itself still uses 1120px and 1280px internally.
 */
export const PANEL_NARROW_MAX_WIDTH_PX = 900;

export const PANEL_NARROW_MEDIA = `(max-width: ${PANEL_NARROW_MAX_WIDTH_PX}px)`;

/** localStorage flag: this browser already accepted the narrow Panel notice. */
export const PANEL_NARROW_ACK_KEY = 'livestrap-panel-narrow-acknowledged';

/**
 * sessionStorage flag: this tab already continued the notice in the current
 * crossing, so the Panel guard does not ask again after sign-in or OAuth.
 */
export const PANEL_NARROW_FLOW_KEY = 'livestrap-panel-narrow-crossing-passed';
