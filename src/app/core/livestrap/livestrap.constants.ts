export enum PackageRole {
  Channel = 'channel',
  Source = 'source',
}

export enum PackageLook {
  Color = 'color',
  Mono = 'mono',
}

export enum LayerLook {
  Inherit = 'inherit',
  Color = 'color',
  Mono = 'mono',
}

export enum SubtitlePreset {
  News = 'news',
  Show = 'show',
  Custom = 'custom',
}

export enum ElementType {
  Logo = 'logo',
  Clock = 'clock',
  Title = 'title',
  Subtitle = 'subtitle',
  Breaking = 'breaking',
  Ticker = 'ticker',
  Weather = 'weather',
  Finance = 'finance',
}

/** One Title template. Queue items pick one. Primary / Secondary / Accent are shared by the Layer. */
export enum TitleVariant {
  Strap = 'strap',
  NameSuper = 'name-super',
  Credit = 'credit',
  NameSource = 'name-source',
  NameStack = 'name-stack',
  Banner = 'banner',
  Locator = 'locator',
  StoryLocator = 'story-locator',
}

/** Which text Style a Title run paints with. Stored keys stay `a` / `b` / `c`. */
export enum TitleStyleKey {
  A = 'a',
  B = 'b',
  C = 'c',
}

/** Fields a Title template asks the operator to fill. */
export enum TitleField {
  Index = 'index',
  A = 'a',
  B = 'b',
  C = 'c',
  Source = 'source',
}

export enum OutputKind {
  Package = 'package',
  Layer = 'layer',
}

export enum LayoutUnit {
  Percent = 'percent',
  Pixel = 'px',
}

export enum Anchor {
  TopLeft = 'top-left',
  TopCenter = 'top-center',
  TopRight = 'top-right',
  CenterLeft = 'center-left',
  Center = 'center',
  CenterRight = 'center-right',
  BottomLeft = 'bottom-left',
  BottomCenter = 'bottom-center',
  BottomRight = 'bottom-right',
}

export enum PreviewBackdrop {
  Checkerboard = 'checkerboard',
  /** Dark preview plate — not Studio mode (edit mode). */
  Dim = 'dim',
}

/**
 * Package Panel edit mode (OBS Studio Mode idea):
 * - Direct = edit Program live (one On air monitor; auto-save)
 * - Studio = Preview + Program (Pending | On air; Save to air)
 * Not the Alpha/Dim stage backdrop.
 */
export enum PackageEditMode {
  Direct = 'direct',
  Studio = 'studio',
}

/** localStorage key prefix — value is per package id. */
export const EDIT_MODE_STORAGE_PREFIX = 'livestrap-package-edit-mode:';

/** localStorage key prefix — recent Live bar lines, per layer public token. */
export const TITLE_LIVE_HISTORY_PREFIX = 'livestrap-title-live-history:';

/** How many recent lines each Live field keeps. */
export const TITLE_LIVE_HISTORY_LIMIT = 15;

/** Default for new / unknown packages — safer (Save before air). */
export const DEFAULT_PACKAGE_EDIT_MODE = PackageEditMode.Studio;

/**
 * OBS canvas width Logo `px` layouts are authored against. Stage renders
 * them as a share of its own width, so tiles / desk / OBS stay proportional.
 */
export const STAGE_REFERENCE_WIDTH_PX = 1920;

/** OBS canvas height (16:9 of the reference width). */
export const STAGE_REFERENCE_HEIGHT_PX = 1080;

export interface ElementDef {
  type: ElementType;
  label: string;
  description: string;
  shipped: boolean;
}

export const ELEMENT_CATALOG: readonly ElementDef[] = [
  {
    type: ElementType.Logo,
    label: 'Logo',
    description: 'Station or show bug',
    shipped: true,
  },
  {
    type: ElementType.Clock,
    label: 'Clock',
    description: 'On-air clock',
    shipped: true,
  },
  {
    type: ElementType.Title,
    label: 'Title',
    description: 'Lower-third title and name tag',
    shipped: true,
  },
  {
    type: ElementType.Subtitle,
    label: 'Subtitle',
    description: 'Live captions',
    shipped: true,
  },
  {
    type: ElementType.Breaking,
    label: 'Breaking',
    description: 'Vertical breaking news',
    shipped: true,
  },
  {
    type: ElementType.Ticker,
    label: 'Ticker',
    description: 'Scrolling news bar',
    shipped: true,
  },
  {
    type: ElementType.Weather,
    label: 'Weather',
    description: 'Temperature bug',
    shipped: true,
  },
  {
    type: ElementType.Finance,
    label: 'Finance',
    description: 'Stock crawl or index card',
    shipped: true,
  },
];

/** Realtime broadcast topic is `livestrap-output:{public_token}` — same secret as `/o/:token`. */
export const OVERLAY_CHANNEL_PREFIX = 'livestrap-output:';
export const OVERLAY_BROADCAST_EVENT = 'sync';
/** Small live-cue payload on the same broadcast event (not a full output snapshot). */
export const OVERLAY_CUE_KIND = 'cue';
/**
 * Title On/Off and Live Push. Same broadcast event as a cue. Not a full snapshot.
 * `onAir` and `live.on` are excluded from content `rev`; Live text is not.
 */
export const OVERLAY_TITLE_KIND = 'title';
/**
 * If Realtime drops a packet, overlay catches up. Not the live cue path.
 * Each tick calls the tiny `livestrap_get_output_state_by_token` (content
 * `rev` + stored cues) and only downloads the full output when `rev` changed.
 */
export const OVERLAY_SAFETY_POLL_MS = 30_000;
/** Overlay announces itself on its channel so the Panel can skip Layer tokens nobody watches. */
export const OVERLAY_PRESENCE_ROLE = 'overlay';
/** Max wait for the first Presence sync before the Panel assumes someone is listening. */
export const PRESENCE_SYNC_WAIT_MS = 1_500;
/** Wait at most this long for a web font before showing the next cue. */
export const SUBTITLE_FONT_LOAD_MS = 400;

/** Admin UI is always the desktop 3-pane. Phones/tablets get this layout (pinch-zoom), not a stacked reflow. Overlay `/o/:token` stays device-width. */
export const DESKTOP_MIN_WIDTH_PX = 1280;
export const DESKTOP_VIEWPORT = `width=${DESKTOP_MIN_WIDTH_PX}`;
export const PAGE_VIEWPORT = 'width=device-width, initial-scale=1';

/** Package Output: `0` = cut (instant). Default fade is 400ms. */
export const CUT_DURATION_MS = 0;
export const DEFAULT_DURATION_MS = 400;
export const MAX_DURATION_MS = 5000;
/** Mouse wheel never goes below this; use Cut for 0 (the ms field hides on Cut). */
export const WHEEL_MIN_FADE_MS = 50;

/** Logo Place uses inset-from-anchor: X/Y are offsets from the Anchor edges. */
export const DEFAULT_LOGO_LAYOUT = {
  x: 24,
  y: 24,
  unit: LayoutUnit.Pixel,
  anchor: Anchor.TopLeft,
  scale: 1,
} as const;

/** Same inset model as Logo. Bottom center ignores X; Y is inset from the bottom edge. */
export const DEFAULT_SUBTITLE_LAYOUT = {
  x: 4,
  y: 11,
  unit: LayoutUnit.Percent,
  anchor: Anchor.BottomCenter,
  scale: 1,
} as const;

/** Scale 1 type size: percent of Stage / OBS viewport height (ffmpeg FontSize 16.1 on PlayRes 288). */
export const SUBTITLE_FONT_VH = 5.6;
export const SUBTITLE_SHOW_FONT_VH = 7.2;

export const TEXT_WEIGHT_REGULAR = 400 as const;
export const TEXT_WEIGHT_MEDIUM = 500 as const;
export const TEXT_WEIGHT_BOLD = 700 as const;

export type TextWeight =
  | typeof TEXT_WEIGHT_REGULAR
  | typeof TEXT_WEIGHT_MEDIUM
  | typeof TEXT_WEIGHT_BOLD;

/** Default second stop when Gradient is turned on. `90` is left to right. */
export const TEXT_GRADIENT_TO = '#7ec8ff';
export const TEXT_GRADIENT_ANGLE = 90;

/**
 * Fallback family names that are Latin even when they are not the first name
 * in a dropdown stack (Segoe UI / Impact fall back to these).
 */
export const LATIN_FONT_ALIASES: readonly string[] = [
  'Arial',
  'Arial Narrow',
  'Arial Black',
];

export const LAYER_LOOK_OPTIONS: readonly {
  value: LayerLook;
  label: string;
}[] = [
  { value: LayerLook.Color, label: 'Color' },
  { value: LayerLook.Mono, label: 'B&W' },
];

export type SubtitleFontGroup = 'web' | 'installed';

export interface SubtitleFontOption {
  value: string;
  label: string;
  group: SubtitleFontGroup;
  /** Latin face: English and digits use the full letter spacing. Absent = CJK tracking (×0.4). */
  latin?: boolean;
}

export const SUBTITLE_FONT_GROUPS: readonly {
  id: SubtitleFontGroup;
  label: string;
}[] = [
  { id: 'web', label: 'Web fonts (any computer)' },
  { id: 'installed', label: 'Installed on OBS PC' },
];

export const SUBTITLE_FONT_OPTIONS: readonly SubtitleFontOption[] = [
  {
    value: "'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif",
    label: 'Noto Sans TC',
    group: 'web',
  },
  {
    value: "'Noto Serif TC', 'Songti TC', 'PMingLiU', serif",
    label: 'Noto Serif TC',
    group: 'web',
  },
  {
    value: "'LXGW WenKai TC', 'DFKai-SB', serif",
    label: 'LXGW WenKai TC',
    group: 'web',
  },
  {
    value: "'Huninn', 'Microsoft JhengHei', sans-serif",
    label: 'Huninn',
    group: 'web',
  },
  {
    value: "'Chocolate Classical Sans', 'Microsoft JhengHei', sans-serif",
    label: 'Chocolate Classical Sans',
    group: 'web',
  },
  {
    value: "'Zen Maru Gothic', 'Yu Gothic', sans-serif",
    label: 'Zen Maru Gothic',
    group: 'web',
  },
  {
    value: "'Oswald', 'Arial Narrow', sans-serif",
    label: 'Oswald',
    group: 'web',
    latin: true,
  },
  {
    value: "'Bebas Neue', Impact, sans-serif",
    label: 'Bebas Neue',
    group: 'web',
    latin: true,
  },
  {
    value: "'Inter', 'Segoe UI', sans-serif",
    label: 'Inter',
    group: 'web',
    latin: true,
  },
  {
    value: "'華康中黑體', '華康中黑體(P)', 'DFHei', 'Microsoft JhengHei', 'Segoe UI', sans-serif",
    label: 'DFHei',
    group: 'installed',
  },
  {
    value: "'Microsoft JhengHei', 'Segoe UI', sans-serif",
    label: 'Microsoft JhengHei',
    group: 'installed',
  },
  {
    value: "'PingFang TC', 'PingFang HK', 'Heiti TC', sans-serif",
    label: 'PingFang TC',
    group: 'installed',
  },
  {
    value: "'Microsoft YaHei', 'PingFang SC', sans-serif",
    label: 'Microsoft YaHei',
    group: 'installed',
  },
  {
    value: "'DFKai-SB', 'BiauKai', 'Kaiti TC', serif",
    label: 'BiauKai',
    group: 'installed',
  },
  {
    value: "'PMingLiU', 'MingLiU', 'Songti TC', serif",
    label: 'MingLiU',
    group: 'installed',
  },
  {
    value: "'華康圓體', 'Yu Gothic', 'PingFang TC', 'Microsoft JhengHei', sans-serif",
    label: 'Round gothic',
    group: 'installed',
  },
  {
    value: "'Segoe UI', Arial, sans-serif",
    label: 'Segoe UI / Arial',
    group: 'installed',
    latin: true,
  },
  {
    value: "'Roboto', Arial, sans-serif",
    label: 'Roboto',
    group: 'installed',
    latin: true,
  },
  {
    value: "'Impact', 'Arial Black', sans-serif",
    label: 'Impact',
    group: 'installed',
    latin: true,
  },
];

export const PACKAGE_ROLE_OPTIONS: readonly {
  value: PackageRole;
  label: string;
}[] = [
  { value: PackageRole.Channel, label: 'Channel' },
  { value: PackageRole.Source, label: 'Source' },
];

export const ANCHOR_OPTIONS: readonly {
  value: Anchor;
  label: string;
}[] = [
  { value: Anchor.TopLeft, label: 'Top left' },
  { value: Anchor.TopCenter, label: 'Top center' },
  { value: Anchor.TopRight, label: 'Top right' },
  { value: Anchor.CenterLeft, label: 'Center left' },
  { value: Anchor.Center, label: 'Center' },
  { value: Anchor.CenterRight, label: 'Center right' },
  { value: Anchor.BottomLeft, label: 'Bottom left' },
  { value: Anchor.BottomCenter, label: 'Bottom center' },
  { value: Anchor.BottomRight, label: 'Bottom right' },
];

export const ANCHOR_GRID_OPTIONS: readonly {
  value: Anchor;
  label: string;
  icon: string;
}[] = [
  { value: Anchor.TopLeft, label: 'Top left', icon: 'north_west' },
  { value: Anchor.TopCenter, label: 'Top center', icon: 'north' },
  { value: Anchor.TopRight, label: 'Top right', icon: 'north_east' },
  { value: Anchor.CenterLeft, label: 'Center left', icon: 'west' },
  { value: Anchor.Center, label: 'Center', icon: 'fiber_manual_record' },
  { value: Anchor.CenterRight, label: 'Center right', icon: 'east' },
  { value: Anchor.BottomLeft, label: 'Bottom left', icon: 'south_west' },
  { value: Anchor.BottomCenter, label: 'Bottom center', icon: 'south' },
  { value: Anchor.BottomRight, label: 'Bottom right', icon: 'south_east' },
];

/** Subtitle text alignment inside its box (independent of Anchor). */
export const SUBTITLE_ALIGN_OPTIONS: readonly {
  value: 'left' | 'center' | 'right';
  label: string;
  icon: string;
}[] = [
  { value: 'left', label: 'Align left', icon: 'format_align_left' },
  { value: 'center', label: 'Align center', icon: 'format_align_center' },
  { value: 'right', label: 'Align right', icon: 'format_align_right' },
];

export const LAYOUT_UNIT_OPTIONS: readonly {
  value: LayoutUnit;
  label: string;
}[] = [
  { value: LayoutUnit.Percent, label: '%' },
  { value: LayoutUnit.Pixel, label: 'px' },
];

export const SAMPLE_LOGO_URL = '/icons/3d/apps.png';

export const SAMPLE_SUBTITLE_LINES: readonly string[] = [
  'This is the first caption.',
  'Down cues the next sentence.',
  'Blank clears the air.',
];

export const LOGO_ACCEPT = 'image/png,image/webp';

export const LOGO_MAX_BYTES = 1_500_000;

// Public Supabase Storage bucket — Logo images upload here instead of being
// embedded as base64 in `payload.imageUrl`. Overlay used to poll the RPC
// every 300ms with the file inside `payload` (uncached PostgREST egress).
// A Storage URL is a few bytes; the browser caches the image. Overlay now
// listens on Realtime and only re-fetches the RPC on connect / safety poll.
// See supabase/migrations/*_livestrap_storage.sql.
export const LOGO_BUCKET = 'livestrap-logo';

/** Clock and Weather text box. Top right matches a typical bug. */
export const DEFAULT_CLOCK_LAYOUT = {
  x: 3,
  y: 3,
  unit: LayoutUnit.Percent,
  anchor: Anchor.TopRight,
  scale: 1,
} as const;

export const DEFAULT_WEATHER_LAYOUT = {
  x: 3,
  y: 8,
  unit: LayoutUnit.Percent,
  anchor: Anchor.TopRight,
  scale: 1,
} as const;

export const DEFAULT_BUG_BACKGROUND_LAYOUT = {
  x: 2,
  y: 2,
  unit: LayoutUnit.Percent,
  anchor: Anchor.TopRight,
  scale: 1,
} as const;

/** Default type size for Clock / Weather (vh). */
export const BUG_FONT_VH = 3.5;

/**
 * Breaking counts every code point as 1 (CJK, letters, digits, spaces).
 * A line over the max is rejected. The warn threshold still saves, but the
 * auto-fit size will be small inside the fixed-height bar.
 */
export const BREAKING_MAX_CHARS = 24;
export const BREAKING_WARN_CHARS = 20;
export const BREAKING_SECONDS_DEFAULT = 8;
/** Breaking swaps this long after the wall-clock slot boundary, so a timer that fires a hair early still reads the new slot. */
export const BREAKING_SLOT_MARGIN_MS = 5;
export const BREAKING_SECONDS_MIN = 2;
export const BREAKING_SECONDS_MAX = 60;
/** Fixed text-box height, percent of Stage height. */
export const BREAKING_HEIGHT_DEFAULT = 54;

/** Default type size for Breaking / Ticker (vh). Breaking may auto-fit smaller. */
export const NEWS_FONT_VH = 3.2;

/** Ticker speed is a percent of the scroll span per second (stage width, or height when moving up). */
export const TICKER_SPEED_DEFAULT = 6;
export const TICKER_SPEED_MIN = 1;
export const TICKER_SPEED_MAX = 40;
/** Gap between ticker items, in em. */
export const TICKER_GAP_DEFAULT = 4;
export const TICKER_GAP_MIN = 0;
export const TICKER_GAP_MAX = 12;
/** Fade width as a percent of the ticker text window. */
export const TICKER_FADE_WIDTH_DEFAULT = 8;
export const TICKER_FADE_WIDTH_MIN = 0;
export const TICKER_FADE_WIDTH_MAX = 40;
/** Old ticker layouts stored width and height as a percent of the stage. */
export const TICKER_WIDTH_DEFAULT = 100;
export const TICKER_HEIGHT_DEFAULT = 8;
/** Text window, pixels on the 1920×1080 stage. */
export const TICKER_BOX_MIN = 8;
export const TICKER_BOX_WIDTH_DEFAULT = STAGE_REFERENCE_WIDTH_PX;
/** 8% of stage height, the old percent default. */
export const TICKER_BOX_HEIGHT_DEFAULT = 86.4;
export const TICKER_BOX_Y_DEFAULT =
  STAGE_REFERENCE_HEIGHT_PX - TICKER_BOX_HEIGHT_DEFAULT;

export const NEWS_INSERT_OPTIONS: readonly {
  value: 'top' | 'after' | 'bottom';
  label: string;
}[] = [
  { value: 'top', label: 'Top' },
  { value: 'after', label: 'After selected' },
  { value: 'bottom', label: 'Bottom' },
];

export const SAMPLE_BREAKING_LINES: readonly string[] = [
  'Breaking news sample',
  'Second line',
];

export const SAMPLE_TICKER_LINES: readonly string[] = [
  'This is the first ticker line',
  'The second line follows from the right',
];

/** Vertical breaking bar. Height is the fixed text box; width shrinks to the glyphs. */
export const DEFAULT_BREAKING_LAYOUT = {
  x: 2,
  y: 8,
  unit: LayoutUnit.Percent,
  anchor: Anchor.TopLeft,
  scale: 1,
  height: BREAKING_HEIGHT_DEFAULT,
} as const;

/** Finance crawl along the top. Same stage-pixel window as Ticker. */
export const FINANCE_CRAWL_HEIGHT_PX = 56;
export const DEFAULT_FINANCE_CRAWL_LAYOUT = {
  x: 0,
  y: 0,
  unit: LayoutUnit.Pixel,
  anchor: Anchor.TopLeft,
  scale: 1,
  width: STAGE_REFERENCE_WIDTH_PX,
  height: FINANCE_CRAWL_HEIGHT_PX,
} as const;

/** Optional Finance background. Full-width bar along the top, same idea as Ticker's plate. */
export const DEFAULT_FINANCE_BACKGROUND_LAYOUT = {
  x: 0,
  y: 0,
  unit: LayoutUnit.Percent,
  anchor: Anchor.TopCenter,
  scale: 1,
  width: 100,
} as const;

/** One-by-one index / rate card. Bottom right, clear of a bottom news crawl. */
export const DEFAULT_FINANCE_CYCLE_LAYOUT = {
  x: 2,
  y: 14,
  unit: LayoutUnit.Percent,
  anchor: Anchor.BottomRight,
  scale: 1,
} as const;

/** East Money quotes. Shared by every Stage on the page. */
export const FINANCE_CACHE_MS = 60_000;
/** Frankfurter rates move once a day. */
export const FINANCE_FX_CACHE_MS = 30 * 60 * 1000;

/** Full-width crawl along the bottom. X / Y / Width / Height are stage pixels from the top left. */
export const DEFAULT_TICKER_LAYOUT = {
  x: 0,
  y: TICKER_BOX_Y_DEFAULT,
  unit: LayoutUnit.Pixel,
  anchor: Anchor.TopLeft,
  scale: 1,
  width: TICKER_BOX_WIDTH_DEFAULT,
  height: TICKER_BOX_HEIGHT_DEFAULT,
} as const;

export const DEFAULT_BREAKING_BACKGROUND_LAYOUT = {
  x: 1,
  y: 4,
  unit: LayoutUnit.Percent,
  anchor: Anchor.TopLeft,
  scale: 1,
} as const;

export const DEFAULT_TICKER_BACKGROUND_LAYOUT = {
  x: 0,
  y: 0,
  unit: LayoutUnit.Percent,
  anchor: Anchor.BottomCenter,
  scale: 1,
  width: TICKER_WIDTH_DEFAULT,
} as const;

/** Layer row layout. Title places each variant from `payload.title.variants`. */
export const DEFAULT_TITLE_LAYOUT = {
  x: 0,
  y: 0,
  unit: LayoutUnit.Percent,
  anchor: Anchor.BottomLeft,
  scale: 1,
} as const;

/** Primary / Secondary / Accent type size (vh) before Place Scale. */
export const TITLE_FONT_A = 4.6;
export const TITLE_FONT_B = 3;
export const TITLE_FONT_C = 5.6;

/**
 * Title box X / Y / Width, design pixels on a 1920-wide stage.
 * 1 unit is 1/1920 of Stage width (the same share Logo uses for px).
 */
export const TITLE_PX_X_MIN = -960;
export const TITLE_PX_X_MAX = 1920;
export const TITLE_PX_Y_MIN = -540;
export const TITLE_PX_Y_MAX = 1080;
export const TITLE_PX_W_MIN = 8;
export const TITLE_PX_W_MAX = 1920;
/** Run padding used when estimating ink width (0.4em each side). */
export const TITLE_RUN_PAD_X_EM = 0.8;

export const TITLE_FONT_STACK =
  "'華康中黑體', '華康中黑體(P)', 'DFHei', 'Microsoft JhengHei', 'Segoe UI', sans-serif";

export interface TitleFieldDef {
  key: TitleField;
  label: string;
  styleKey: TitleStyleKey;
}

export interface TitleVariantDef {
  value: TitleVariant;
  label: string;
  fields: readonly TitleFieldDef[];
}

export const TITLE_VARIANTS: readonly TitleVariantDef[] = [
  {
    value: TitleVariant.Strap,
    label: 'Strap',
    fields: [
      { key: TitleField.Index, label: 'Index', styleKey: TitleStyleKey.B },
      { key: TitleField.A, label: 'Headline', styleKey: TitleStyleKey.A },
    ],
  },
  {
    value: TitleVariant.NameSuper,
    label: 'Name super',
    fields: [
      { key: TitleField.A, label: 'Name', styleKey: TitleStyleKey.A },
      { key: TitleField.B, label: 'Title', styleKey: TitleStyleKey.B },
    ],
  },
  {
    value: TitleVariant.Credit,
    label: 'Credit',
    fields: [
      { key: TitleField.B, label: 'Role', styleKey: TitleStyleKey.B },
      { key: TitleField.A, label: 'Name', styleKey: TitleStyleKey.A },
    ],
  },
  {
    value: TitleVariant.NameSource,
    label: 'Name + source',
    fields: [
      { key: TitleField.A, label: 'Name', styleKey: TitleStyleKey.A },
      { key: TitleField.B, label: 'Title', styleKey: TitleStyleKey.B },
      { key: TitleField.Source, label: 'Source', styleKey: TitleStyleKey.B },
    ],
  },
  {
    value: TitleVariant.NameStack,
    label: 'Name stack',
    fields: [
      { key: TitleField.A, label: 'Name', styleKey: TitleStyleKey.A },
      { key: TitleField.B, label: 'Title', styleKey: TitleStyleKey.B },
    ],
  },
  {
    value: TitleVariant.Banner,
    label: 'Banner',
    fields: [{ key: TitleField.C, label: 'Headline', styleKey: TitleStyleKey.C }],
  },
  {
    value: TitleVariant.Locator,
    label: 'Locator',
    fields: [{ key: TitleField.A, label: 'Label', styleKey: TitleStyleKey.A }],
  },
  {
    value: TitleVariant.StoryLocator,
    label: 'Story + locator',
    fields: [
      { key: TitleField.A, label: 'Headline', styleKey: TitleStyleKey.A },
      { key: TitleField.B, label: 'Subhead', styleKey: TitleStyleKey.B },
      { key: TitleField.Source, label: 'Locator', styleKey: TitleStyleKey.B },
    ],
  },
];

/**
 * Item style dropdown value for the Live bar.
 * Not a `TitleVariant`. Do not write it into `title.variants` —
 * the legacy variants key `live` is Locator.
 */
export const TITLE_LIVE_PLACE = 'live' as const;

export const TITLE_STYLE_OPTIONS: readonly {
  value: TitleStyleKey;
  label: string;
}[] = [
  { value: TitleStyleKey.A, label: 'Primary' },
  { value: TitleStyleKey.B, label: 'Secondary' },
  { value: TitleStyleKey.C, label: 'Accent' },
];

export const CLOCK_FORMAT_CUSTOM = '__custom__';

export interface ClockFormatOption {
  value: string;
  label: string;
}

/** Predefined DatePipe names plus patterns. Chinese literals pass through the pattern. */
export const CLOCK_FORMAT_OPTIONS: readonly ClockFormatOption[] = [
  { value: 'HH:mm:ss', label: 'HH:mm:ss' },
  { value: 'HH:mm', label: 'HH:mm' },
  { value: 'hh:mm:ss a', label: 'hh:mm:ss AM/PM' },
  { value: 'hh:mm a', label: 'hh:mm AM/PM' },
  { value: 'yyyy-MM-dd HH:mm:ss', label: 'YYYY-MM-DD HH:mm:ss' },
  { value: 'yyyy-MM-dd HH:mm', label: 'YYYY-MM-DD HH:mm' },
  { value: 'yyyy-MM-dd', label: 'YYYY-MM-DD' },
  { value: 'y年M月d日', label: 'CJK date' },
  { value: 'y年M月d日 HH:mm:ss', label: 'CJK date HH:mm:ss' },
  { value: 'y年M月d日 EEEE HH:mm', label: 'CJK date, weekday HH:mm' },
  { value: 'short', label: 'short' },
  { value: 'medium', label: 'medium' },
  { value: 'long', label: 'long' },
  { value: 'full', label: 'full' },
  { value: 'shortDate', label: 'shortDate' },
  { value: 'mediumDate', label: 'mediumDate' },
  { value: 'longDate', label: 'longDate' },
  { value: 'fullDate', label: 'fullDate' },
  { value: 'shortTime', label: 'shortTime' },
  { value: 'mediumTime', label: 'mediumTime' },
  { value: 'longTime', label: 'longTime' },
  { value: 'fullTime', label: 'fullTime' },
];

export const CLOCK_LOCALE_OPTIONS: readonly {
  value: 'en' | 'zh-Hant';
  label: string;
}[] = [
  { value: 'zh-Hant', label: 'Traditional Chinese' },
  { value: 'en', label: 'English' },
];

export const CLOCK_TIMEZONE_LOCAL = '';

export const CLOCK_TIMEZONE_OPTIONS: readonly {
  value: string;
  label: string;
}[] = [
  { value: CLOCK_TIMEZONE_LOCAL, label: 'Local' },
  { value: 'Asia/Hong_Kong', label: 'Hong Kong' },
  { value: 'Asia/Taipei', label: 'Taipei' },
  { value: 'Asia/Tokyo', label: 'Tokyo' },
  { value: 'Asia/Seoul', label: 'Seoul' },
  { value: 'Asia/Singapore', label: 'Singapore' },
  { value: 'Asia/Shanghai', label: 'Shanghai' },
  { value: 'UTC', label: 'UTC' },
  { value: 'Europe/London', label: 'London' },
  { value: 'Europe/Paris', label: 'Paris' },
  { value: 'America/New_York', label: 'New York' },
  { value: 'America/Los_Angeles', label: 'Los Angeles' },
  { value: 'Australia/Sydney', label: 'Sydney' },
];

export const WEATHER_UNIT_OPTIONS: readonly {
  value: 'alternate' | 'c' | 'f';
  label: string;
}[] = [
  { value: 'alternate', label: 'C / F each minute' },
  { value: 'c', label: 'Celsius' },
  { value: 'f', label: 'Fahrenheit' },
];

/** Open-Meteo current conditions. Shared by every Stage that shows the same place. */
export const WEATHER_CACHE_MS = 10 * 60 * 1000;
