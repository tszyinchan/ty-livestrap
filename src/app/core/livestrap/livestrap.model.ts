import { RecordStatus } from '../models/status.enum';
import {
  Anchor,
  ElementType,
  LayerLook,
  LayoutUnit,
  OutputKind,
  PackageLook,
  PackageRole,
  SubtitlePreset,
  TextWeight,
  TitleField,
  TitleStyleKey,
  TitleVariant,
} from './livestrap.constants';

export interface Layout {
  x: number;
  y: number;
  unit: LayoutUnit;
  anchor: Anchor;
  scale: number;
  width?: number | null;
  height?: number | null;
}

export interface LogoPayload {
  imageUrl: string;
  fileName?: string;
}

/** Text alignment inside the Subtitle box; independent of Anchor. */
export type SubtitleAlign = 'left' | 'center' | 'right';

/**
 * Shared text paint for Subtitle and later text Elements.
 * Every field is optional so a missing value keeps the previous look.
 */
export interface TextPaint {
  fontFamily?: string;
  fontSize?: number;
  /** `700` = bold. Absent = preset default (News 400, Show 500). */
  fontWeight?: TextWeight;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  color?: string;
  /** Second stop. Present = linear gradient from `color`; absent = solid fill. */
  gradientTo?: string;
  /** CSS `linear-gradient` angle. `90` = left to right. */
  gradientAngle?: number;
  letterSpacing?: number;
  lineHeight?: number;
  scaleX?: number;
  scaleY?: number;
  borderWidth?: number;
  borderColor?: string;
  shadowAngle?: number;
  shadowDistance?: number;
  shadowRadius?: number;
  shadowColor?: string;
}

export interface SubtitleStyle extends TextPaint {
  preset: SubtitlePreset;
  textAlign?: SubtitleAlign;
}

/** Optional image behind Clock / Weather text. Place is independent of the text box. */
export interface Background {
  imageUrl: string;
  fileName?: string;
  layout: Layout;
}

export type ClockLocale = 'en' | 'zh-Hant';
export type ClockMode = 'live' | 'custom';

export interface ClockSettings {
  /** Angular `DatePipe` name or pattern. */
  format: string;
  locale: ClockLocale;
  /** IANA zone. Empty = the viewer's local zone. */
  timeZone: string;
  mode: ClockMode;
  /** UTC instant of the wall-clock time the operator pushed. */
  customBaseMs: number | null;
  /** `Date.now()` on the Panel when Push was clicked. */
  customPushedAtMs: number | null;
}

export interface WeatherLocation {
  name: string;
  lat: number;
  lon: number;
}

export type WeatherUnitMode = 'alternate' | 'c' | 'f';

export interface WeatherSettings {
  location: WeatherLocation | null;
  unitMode: WeatherUnitMode;
  /** Space between temperature and humidity, in em. */
  gapHum: number;
  /** Space between humidity and the condition icon, in em. */
  gapIcon: number;
}

/** Which colour means a rise. Hong Kong news uses red. */
export type FinanceRise = 'red' | 'green';

export type FinanceMode = 'crawl' | 'cycle';

/**
 * Finance look. Symbols stay in the catalog. Crawl speed / gap / fade use the
 * same units as Ticker; one-by-one seconds use the same range as Breaking.
 */
export interface FinanceSettings {
  mode: FinanceMode;
  /**
   * Crawl stock ids, in catalog order. Absent on an old row means the whole board.
   * An empty array means the operator turned every name off.
   */
  boardIds?: string[];
  /** Enabled cycle ids, in catalog order. Crawl ignores this. */
  cycleIds: string[];
  secondsPerItem: number;
  speed: number;
  gap: number;
  fadeLeft: boolean;
  fadeRight: boolean;
  fadeWidth: number;
  rise: FinanceRise;
}

/** One news line. `id` stays put for "Apply now"; "Next pass" mints a new id. */
export interface NewsItem {
  id: string;
  text: string;
  enabled: boolean;
}

export type NewsInsertAt = 'top' | 'after' | 'bottom';

export interface BreakingSettings {
  /** How long each enabled line stays up, then the next one. */
  secondsPerItem: number;
}

/** `horizontal` scrolls right to left. `vertical` is one upright column scrolling up. */
export type TickerDirection = 'horizontal' | 'vertical';

export interface TickerSettings {
  direction: TickerDirection;
  /**
   * Percent of the stage span per second.
   * Horizontal uses stage width. Vertical uses stage height.
   */
  speed: number;
  /** Space between items, in em, along the scroll. */
  gap: number;
  /**
   * Exit edge and entry edge. Horizontal: left / right.
   * Vertical: top / bottom (same two fields, labels change on the desk).
   */
  fadeLeft: boolean;
  fadeRight: boolean;
  /** Fade length as a percent of the text window. */
  fadeWidth: number;
}

/** Inner cue / future Layer animation. Not Package Appear. */
export interface LayerTransition {
  duration_ms: number;
}

/** Where the word sits inside its own box. */
export type TitleAlign = 'left' | 'center' | 'right';

/**
 * One text box on the Stage. Anchor is the 9-grid cell; X / Y are design pixels
 * inset from that cell (1920-wide canvas, same unit as Logo px). Width is the
 * box in those pixels. Align places the word inside the box.
 * Text longer than Width squashes inside that box only.
 */
export interface TitleSlot {
  anchor: Anchor;
  x: number;
  y: number;
  width: number;
  align: TitleAlign;
}

export type TitleSlots = Partial<Record<TitleField, TitleSlot>>;

/** One saved Title. Empty strings are kept so an edit can clear a field. */
export interface TitleItem {
  id: string;
  variant: TitleVariant;
  index: string;
  a: string;
  b: string;
  c: string;
  source: string;
}

/** Live breaking bar. Text stays put until that field is Pushed. */
export interface TitleLive {
  a: string;
  b: string;
  source: string;
  on: boolean;
}

/** Per-template background and each word's own box. Background and words are placed separately. */
export interface TitleVariantLayout {
  background?: Background;
  slots: TitleSlots;
}

export interface TitleSettings {
  items: TitleItem[];
  /** Item ids on screen. Same template may overlap; the operator manages that. */
  onAir: string[];
  live: TitleLive;
  /**
   * Item style for the Live bar. Same boxes as Story + locator.
   * Old rows omit this; readers copy that layer's Story + locator once.
   * Not a queue template, and not `variants.live` (that legacy key is Locator).
   */
  liveLayout: TitleVariantLayout;
  styles: Record<TitleStyleKey, SubtitleStyle>;
  variants: Record<TitleVariant, TitleVariantLayout>;
}

export type TitleFieldMap = Record<TitleField, string>;

export interface SubtitlePayload {
  lines: string[];
  /** On-air cue. `null` = blank air. */
  index: number | null;
  /** Last clicked / last on-air row. Kept when Blank. */
  cursor: number;
  style: SubtitleStyle;
  transition: LayerTransition;
}

export type LayerPayload = LogoPayload &
  SubtitlePayload & {
    background?: Background;
    clock?: ClockSettings;
    weather?: WeatherSettings;
    /** Stock crawl or index / rate card. Quotes are not stored here. */
    finance?: FinanceSettings;
    /** Breaking and Ticker queue. Stable ids drive on-air retention. */
    items?: NewsItem[];
    breaking?: BreakingSettings;
    ticker?: TickerSettings;
    /**
     * Title queue, styles, and per-variant place. Nested so it does not
     * collide with the Breaking / Ticker `items` array.
     */
    title?: TitleSettings;
  };

export interface Package {
  id: string;
  seq_no?: number;
  /** Signed-in owner. Layers follow this package; they have no owner of their own. */
  owner_id: string;
  name: string;
  role: PackageRole;
  public_token: string;
  /** `0` = cut. Default fade is `DEFAULT_DURATION_MS`. */
  duration_ms: number;
  look: PackageLook;
  status: RecordStatus;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
}

export interface Layer {
  id: string;
  seq_no?: number;
  package_id: string;
  element_type: ElementType;
  public_token: string;
  name: string;
  layout: Layout;
  payload: LayerPayload;
  visible: boolean;
  look: LayerLook;
  sort_order: number;
  status: RecordStatus;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
}

export interface LayerDraft {
  clientId: string;
  id?: string;
  element_type: ElementType;
  public_token: string;
  name: string;
  layout: Layout;
  payload: LayerPayload;
  visible: boolean;
  look: LayerLook;
  sort_order: number;
  status: RecordStatus;
}

export interface PublicOutput {
  kind: OutputKind;
  packageName: string;
  packageRole: PackageRole;
  durationMs: number;
  look: PackageLook;
  layers: Layer[];
  /** Content signature from the DB (excludes the live cue). */
  rev?: string;
}

/** One Layer's live cue as stored in the DB (safety-poll drift check only). */
export interface OutputStateCue {
  id: string;
  index: number | null;
  cursor: number;
}

/** Title air as stored in the DB (safety-poll drift check only). */
export interface OutputStateTitle {
  id: string;
  onAir: string[];
  liveOn: boolean;
}

/** Tiny safety-poll response: content `rev` + stored cues and Title air. */
export interface OutputState {
  rev: string;
  cues: OutputStateCue[];
  /** Empty when no Title Layer is on the output. */
  titles: OutputStateTitle[];
}

/** Live cue on the overlay broadcast — not a full output snapshot. */
export interface OverlayCueMessage {
  kind: 'cue';
  layerId: string;
  index: number | null;
  cursor: number;
  seq: number;
}

/** Title On/Off or Live Push. Not a full output snapshot. */
export interface OverlayTitleMessage {
  kind: 'title';
  layerId: string;
  onAir: string[];
  live: TitleLive;
  seq: number;
}
