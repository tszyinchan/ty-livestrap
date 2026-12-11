import {
  STAGE_REFERENCE_WIDTH_PX,
  TEXT_WEIGHT_BOLD,
  TEXT_WEIGHT_MEDIUM,
  TITLE_FONT_A,
  TITLE_FONT_B,
  TITLE_FONT_C,
  TITLE_FONT_STACK,
  TITLE_PX_W_MAX,
  TITLE_PX_W_MIN,
  TITLE_PX_X_MAX,
  TITLE_PX_X_MIN,
  TITLE_PX_Y_MAX,
  TITLE_PX_Y_MIN,
  TITLE_LIVE_HISTORY_LIMIT,
  TITLE_LIVE_HISTORY_PREFIX,
  TITLE_RUN_PAD_X_EM,
  TITLE_VARIANTS,
  Anchor,
  LayoutUnit,
  SubtitlePreset,
  TitleField,
  TitleStyleKey,
  TitleVariant,
} from './livestrap.constants';
import {
  Layout,
  SubtitleStyle,
  TextPaint,
  TitleAlign,
  TitleFieldMap,
  TitleItem,
  TitleLive,
  TitleSettings,
  TitleSlot,
  TitleSlots,
  TitleVariantLayout,
} from './livestrap.model';

/** One word before it is placed inside the text box. */
export interface TitleElementModel {
  field: TitleField;
  text: string;
  styleKey: TitleStyleKey;
  slot: TitleSlot;
}

/** One word placed in its own box on the Stage. */
export interface TitlePlacedElement {
  field: TitleField;
  text: string;
  styleKey: TitleStyleKey;
  anchor: Anchor;
  x: number;
  y: number;
  width: number;
  align: TitleAlign;
  /** Horizontal squash so the ink fits this box. 1 = no squash. */
  fit: number;
}

export interface TitlePlace {
  elements: TitlePlacedElement[];
}

/** What the renderer holds for one on-screen Title, before fade phase. */
export interface TitleCardModel {
  key: string;
  elements: TitleElementModel[];
  backgroundUrl: string;
  backgroundLayout: Layout;
}

/** 1vh on a 1080-tall 16:9 stage, in 1920-wide design pixels. */
const TITLE_VH_PX = (STAGE_REFERENCE_WIDTH_PX * 9) / 16 / 100;

const LEGACY_LAYOUT_KEY: Partial<Record<TitleVariant, string>> = {
  [TitleVariant.Strap]: 'headline',
  [TitleVariant.NameSuper]: 'name-tag',
  [TitleVariant.Credit]: 'small-tag',
  [TitleVariant.Locator]: 'live',
  [TitleVariant.Banner]: 'special',
  [TitleVariant.StoryLocator]: 'two-line',
};

export function emptyTitleLive(): TitleLive {
  return { a: '', b: '', source: '', on: false };
}

export function emptyTitleFields(): TitleFieldMap {
  return {
    [TitleField.Index]: '',
    [TitleField.A]: '',
    [TitleField.B]: '',
    [TitleField.C]: '',
    [TitleField.Source]: '',
  };
}

export function isTitleVariant(raw: unknown): raw is TitleVariant {
  return TITLE_VARIANTS.some((variant) => variant.value === raw);
}

/** Stored layout key from the six grouped templates, when this template inherited it. */
export function legacyTitleLayoutKey(variant: TitleVariant): string | undefined {
  return LEGACY_LAYOUT_KEY[variant];
}

/**
 * Read a template id. Grouped keys map forward.
 * `two-line` with a source becomes Story + locator; without one, Name stack.
 */
export function migrateTitleVariant(raw: unknown, source: string): TitleVariant | null {
  if (isTitleVariant(raw)) return raw;
  if (raw === 'two-line') {
    return source.trim()
      ? TitleVariant.StoryLocator
      : TitleVariant.NameStack;
  }
  switch (raw) {
    case 'headline':
      return TitleVariant.Strap;
    case 'name-tag':
      return TitleVariant.NameSuper;
    case 'small-tag':
      return TitleVariant.Credit;
    case 'live':
      return TitleVariant.Locator;
    case 'special':
      return TitleVariant.Banner;
    default:
      return null;
  }
}

export function titleVariantDef(variant: TitleVariant) {
  return (
    TITLE_VARIANTS.find((row) => row.value === variant) ?? TITLE_VARIANTS[0]
  );
}

function isTitleAnchor(raw: unknown): raw is Anchor {
  return (
    raw === Anchor.TopLeft ||
    raw === Anchor.TopCenter ||
    raw === Anchor.TopRight ||
    raw === Anchor.CenterLeft ||
    raw === Anchor.Center ||
    raw === Anchor.CenterRight ||
    raw === Anchor.BottomLeft ||
    raw === Anchor.BottomCenter ||
    raw === Anchor.BottomRight
  );
}

export function clampTitleSlot(raw: unknown, fallback: TitleSlot): TitleSlot {
  const value =
    typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  if (!isTitleAnchor(value['anchor'])) return { ...fallback };
  const storedAlign = value['align'];
  const align: TitleAlign =
    storedAlign === 'left' || storedAlign === 'center' || storedAlign === 'right'
      ? storedAlign
      : fallback.align;
  return {
    anchor: value['anchor'],
    x: clampRange(value['x'], TITLE_PX_X_MIN, TITLE_PX_X_MAX, fallback.x),
    y: clampRange(value['y'], TITLE_PX_Y_MIN, TITLE_PX_Y_MAX, fallback.y),
    width: clampRange(value['width'], TITLE_PX_W_MIN, TITLE_PX_W_MAX, fallback.width),
    align,
  };
}

function clampRange(raw: unknown, min: number, max: number, fallback: number): number {
  const value = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

/** Left inset, right inset, one-line row, and the two rows of a stack. Design px from the anchor edge. */
const TITLE_INSET = 64;
const TITLE_FROM_RIGHT = 64;
const TITLE_LINE_Y = 64;
const TITLE_HIGH_Y = 148;
const TITLE_LOW_Y = 56;

function at(
  anchor: Anchor,
  x: number,
  y: number,
  width: number,
  align: TitleAlign = 'left',
): TitleSlot {
  return { anchor, x, y, width, align };
}

function slotsFor(variant: TitleVariant): TitleSlots {
  const left = Anchor.BottomLeft;
  const right = Anchor.BottomRight;
  switch (variant) {
    case TitleVariant.Strap:
      return {
        [TitleField.Index]: at(left, TITLE_INSET, TITLE_LINE_Y, 200),
        [TitleField.A]: at(left, 280, TITLE_LINE_Y, 1540),
      };
    case TitleVariant.NameSuper:
      return {
        [TitleField.A]: at(left, TITLE_INSET, TITLE_LINE_Y, 360),
        [TitleField.B]: at(left, 450, TITLE_LINE_Y, 680),
      };
    case TitleVariant.Credit:
      return {
        [TitleField.B]: at(left, TITLE_INSET, TITLE_LINE_Y, 160),
        [TitleField.A]: at(left, 250, TITLE_LINE_Y, 420),
      };
    case TitleVariant.NameSource:
      return {
        [TitleField.A]: at(left, TITLE_INSET, TITLE_HIGH_Y, 460),
        [TitleField.B]: at(left, TITLE_INSET, TITLE_LOW_Y, 1400),
        [TitleField.Source]: at(right, TITLE_FROM_RIGHT, TITLE_HIGH_Y, 340, 'right'),
      };
    case TitleVariant.NameStack:
      return {
        [TitleField.A]: at(left, TITLE_INSET, TITLE_HIGH_Y, 460),
        [TitleField.B]: at(left, TITLE_INSET, TITLE_LOW_Y, 1600),
      };
    case TitleVariant.Banner:
      return { [TitleField.C]: at(left, TITLE_INSET, TITLE_LINE_Y, 1760) };
    case TitleVariant.Locator:
      return { [TitleField.A]: at(left, TITLE_INSET, TITLE_LINE_Y, 320) };
    case TitleVariant.StoryLocator:
      return {
        [TitleField.A]: at(left, TITLE_INSET, TITLE_HIGH_Y, 1180),
        [TitleField.B]: at(left, TITLE_INSET, TITLE_LOW_Y, 1760),
        [TitleField.Source]: at(right, TITLE_FROM_RIGHT, TITLE_HIGH_Y, 320, 'right'),
      };
    default:
      return { [TitleField.A]: at(left, TITLE_INSET, TITLE_LINE_Y, 1760) };
  }
}

function variantLayout(variant: TitleVariant): TitleVariantLayout {
  return { slots: slotsFor(variant) };
}

export function defaultTitleBackgroundLayout(variant: TitleVariant): Layout {
  const high =
    variant === TitleVariant.Credit || variant === TitleVariant.Locator;
  return {
    x: 0,
    y: high ? 8 : 4,
    unit: LayoutUnit.Percent,
    anchor: Anchor.BottomLeft,
    scale: 1,
  };
}

export function defaultTitleVariantLayouts(): Record<
  TitleVariant,
  TitleVariantLayout
> {
  return {
    [TitleVariant.Strap]: variantLayout(TitleVariant.Strap),
    [TitleVariant.NameSuper]: variantLayout(TitleVariant.NameSuper),
    [TitleVariant.Credit]: variantLayout(TitleVariant.Credit),
    [TitleVariant.NameSource]: variantLayout(TitleVariant.NameSource),
    [TitleVariant.NameStack]: variantLayout(TitleVariant.NameStack),
    [TitleVariant.Banner]: variantLayout(TitleVariant.Banner),
    [TitleVariant.Locator]: variantLayout(TitleVariant.Locator),
    [TitleVariant.StoryLocator]: variantLayout(TitleVariant.StoryLocator),
  };
}

function paintBase(
  fontSize: number,
  fontWeight: SubtitleStyle['fontWeight'],
  color: string,
): SubtitleStyle {
  return {
    preset: SubtitlePreset.Custom,
    fontFamily: TITLE_FONT_STACK,
    fontSize,
    fontWeight,
    color,
    letterSpacing: 0.04,
    lineHeight: 1.15,
    scaleX: 1,
    scaleY: 1,
    borderWidth: 0,
    borderColor: '#000000',
    shadowDistance: 0,
    shadowRadius: 0,
    shadowAngle: 135,
    shadowColor: '#000000',
  };
}

export function defaultTitleStyles(): Record<TitleStyleKey, SubtitleStyle> {
  return {
    [TitleStyleKey.A]: paintBase(TITLE_FONT_A, TEXT_WEIGHT_BOLD, '#ffffff'),
    [TitleStyleKey.B]: paintBase(TITLE_FONT_B, TEXT_WEIGHT_MEDIUM, '#ffffff'),
    [TitleStyleKey.C]: {
      ...paintBase(TITLE_FONT_C, TEXT_WEIGHT_BOLD, '#ff2d2d'),
      letterSpacing: 0.02,
      borderWidth: 0.06,
      borderColor: '#ffffff',
    },
  };
}

export function cloneTitleVariantLayout(
  layout: TitleVariantLayout,
): TitleVariantLayout {
  return structuredClone(layout);
}

export function emptyTitleSettings(): TitleSettings {
  const variants = defaultTitleVariantLayouts();
  return {
    items: [
      {
        id: 'title-sample',
        variant: TitleVariant.Strap,
        index: '',
        a: 'Sample headline',
        b: '',
        c: '',
        source: '',
      },
    ],
    onAir: [],
    live: emptyTitleLive(),
    liveLayout: cloneTitleVariantLayout(variants[TitleVariant.StoryLocator]),
    styles: defaultTitleStyles(),
    variants,
  };
}

/** Drop Story + locator queue items while the Live bar is on. Places stay separate. */
export function titleAirAfterLive(
  settings: TitleSettings,
  live: TitleLive,
): { onAir: string[]; live: TitleLive } {
  if (!live.on) return { onAir: [...settings.onAir], live };
  const story = new Set(
    settings.items
      .filter((item) => item.variant === TitleVariant.StoryLocator)
      .map((item) => item.id),
  );
  return {
    onAir: settings.onAir.filter((id) => !story.has(id)),
    live,
  };
}

/** Same-template overlap is allowed. A Story + locator item turns the Live bar off. */
export function titleAirAfterItem(
  settings: TitleSettings,
  item: TitleItem,
  on: boolean,
): { onAir: string[]; live: TitleLive } {
  const without = settings.onAir.filter((id) => id !== item.id);
  if (!on) return { onAir: without, live: { ...settings.live } };
  const live =
    item.variant === TitleVariant.StoryLocator
      ? { ...settings.live, on: false }
      : { ...settings.live };
  return { onAir: [...without, item.id], live };
}

export function titleItemSummary(item: TitleItem): string {
  const variant = titleVariantDef(item.variant).label;
  const text = [item.index, item.a, item.b, item.c, item.source]
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .join(' · ');
  return text ? `${variant} — ${text}` : variant;
}

export function titleFieldsOf(item: TitleItem): TitleFieldMap {
  return {
    [TitleField.Index]: item.index,
    [TitleField.A]: item.a,
    [TitleField.B]: item.b,
    [TitleField.C]: item.c,
    [TitleField.Source]: item.source,
  };
}

export function titleItemFromFields(
  id: string,
  variant: TitleVariant,
  fields: TitleFieldMap,
): TitleItem | null {
  const allowed = new Set(titleVariantDef(variant).fields.map((field) => field.key));
  const pick = (key: TitleField): string =>
    allowed.has(key) ? fields[key].trim() : '';
  const item: TitleItem = {
    id,
    variant,
    index: pick(TitleField.Index),
    a: pick(TitleField.A),
    b: pick(TitleField.B),
    c: pick(TitleField.C),
    source: pick(TitleField.Source),
  };
  if (!item.index && !item.a && !item.b && !item.c && !item.source) return null;
  return item;
}

function elementsFor(
  item: Pick<TitleItem, 'variant' | 'index' | 'a' | 'b' | 'c' | 'source'>,
  slots: TitleSlots,
): TitleElementModel[] {
  const defaults = slotsFor(item.variant);
  const fields = titleFieldsOf({ ...item, id: '' });
  const elements: TitleElementModel[] = [];
  for (const field of titleVariantDef(item.variant).fields) {
    const text = fields[field.key].trim();
    if (!text) continue;
    const fallback =
      defaults[field.key] ??
      at(Anchor.BottomLeft, TITLE_INSET, TITLE_LINE_Y, 640);
    elements.push({
      field: field.key,
      text,
      styleKey: field.styleKey,
      slot: slots[field.key] ?? fallback,
    });
  }
  return elements;
}

function cardFor(
  key: string,
  variant: TitleVariant,
  settings: TitleSettings,
  item: Pick<TitleItem, 'variant' | 'index' | 'a' | 'b' | 'c' | 'source'>,
  placeOverride?: TitleVariantLayout,
): TitleCardModel | null {
  const place =
    placeOverride ??
    settings.variants[variant] ??
    defaultTitleVariantLayouts()[variant];
  const elements = elementsFor(item, place.slots);
  if (elements.length === 0) return null;
  const background = place.background;
  return {
    key,
    elements,
    backgroundUrl: background?.imageUrl?.trim() ?? '',
    backgroundLayout: background?.layout ?? defaultTitleBackgroundLayout(variant),
  };
}

/** Cards that should be on screen, before the fade hold. */
export function titleCards(settings: TitleSettings): TitleCardModel[] {
  const cards: TitleCardModel[] = [];
  if (settings.live.on) {
    const live = cardFor(
      'live',
      TitleVariant.StoryLocator,
      settings,
      {
        variant: TitleVariant.StoryLocator,
        index: '',
        a: settings.live.a,
        b: settings.live.b,
        c: '',
        source: settings.live.source,
      },
      settings.liveLayout,
    );
    if (live) cards.push(live);
  }
  for (const id of settings.onAir) {
    const item = settings.items.find((row) => row.id === id);
    if (!item) continue;
    if (settings.live.on && item.variant === TitleVariant.StoryLocator) continue;
    const card = cardFor(item.id, item.variant, settings, item);
    if (card) cards.push(card);
  }
  return cards;
}

function fontVh(style: TextPaint, key: TitleStyleKey): number {
  if (style.fontSize != null && style.fontSize > 0) return style.fontSize;
  if (key === TitleStyleKey.B) return TITLE_FONT_B;
  if (key === TitleStyleKey.C) return TITLE_FONT_C;
  return TITLE_FONT_A;
}

/** One em of this style, in 1920-wide design pixels. */
function emPx(style: TextPaint, key: TitleStyleKey): number {
  const scaleX = style.scaleX != null && style.scaleX > 0 ? style.scaleX : 1;
  return fontVh(style, key) * TITLE_VH_PX * scaleX;
}

function inkPx(text: string, style: TextPaint, key: TitleStyleKey): number {
  const chars = [...text].length;
  if (chars === 0) return 0;
  const em = emPx(style, key);
  const tracking = style.letterSpacing ?? 0;
  const glyphs = chars * em + Math.max(0, chars - 1) * em * tracking;
  return glyphs + em * TITLE_RUN_PAD_X_EM;
}

/**
 * Place each word in its own box. A long word squashes to that box only.
 */
export function titlePlace(
  elements: readonly TitleElementModel[],
  styles: Record<TitleStyleKey, TextPaint>,
): TitlePlace {
  if (elements.length === 0) return { elements: [] };
  const placed: TitlePlacedElement[] = elements.map((element) => {
    const style = styles[element.styleKey];
    const ink = inkPx(element.text, style, element.styleKey);
    const fit = ink > 0 ? Math.min(1, element.slot.width / ink) : 1;
    return {
      field: element.field,
      text: element.text,
      styleKey: element.styleKey,
      anchor: element.slot.anchor,
      x: element.slot.x,
      y: element.slot.y,
      width: element.slot.width,
      align: element.slot.align,
      fit,
    };
  });
  return { elements: placed };
}

export type TitleLiveHistoryField = 'a' | 'b' | 'source';

export interface TitleLiveHistory {
  a: readonly string[];
  b: readonly string[];
  source: readonly string[];
}

const EMPTY_TITLE_LIVE_HISTORY: TitleLiveHistory = { a: [], b: [], source: [] };

function titleLiveHistoryLines(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const text = item.trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    lines.push(text);
    if (lines.length >= TITLE_LIVE_HISTORY_LIMIT) break;
  }
  return lines;
}

/** Recent Live lines for this layer. Missing or broken storage reads as empty. */
export function readTitleLiveHistory(layerKey: string): TitleLiveHistory {
  if (!layerKey || typeof localStorage === 'undefined') return EMPTY_TITLE_LIVE_HISTORY;
  try {
    const raw = localStorage.getItem(`${TITLE_LIVE_HISTORY_PREFIX}${layerKey}`);
    if (!raw) return EMPTY_TITLE_LIVE_HISTORY;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return EMPTY_TITLE_LIVE_HISTORY;
    const record = parsed as Record<string, unknown>;
    return {
      a: titleLiveHistoryLines(record['a']),
      b: titleLiveHistoryLines(record['b']),
      source: titleLiveHistoryLines(record['source']),
    };
  } catch {
    return EMPTY_TITLE_LIVE_HISTORY;
  }
}

/** Put one pushed line at the front of that field. Empty text is ignored. */
export function rememberTitleLiveLine(
  layerKey: string,
  field: TitleLiveHistoryField,
  text: string,
): TitleLiveHistory {
  const current = readTitleLiveHistory(layerKey);
  const trimmed = text.trim();
  if (!layerKey || !trimmed) return current;
  const next: TitleLiveHistory = {
    ...current,
    [field]: [trimmed, ...current[field].filter((line) => line !== trimmed)].slice(
      0,
      TITLE_LIVE_HISTORY_LIMIT,
    ),
  };
  if (typeof localStorage === 'undefined') return next;
  try {
    localStorage.setItem(`${TITLE_LIVE_HISTORY_PREFIX}${layerKey}`, JSON.stringify(next));
  } catch {
    /* private mode / quota */
  }
  return next;
}

/** Copy starts off air. The queue itself is kept. */
export function blankTitleAir(settings: TitleSettings): TitleSettings {
  return {
    ...settings,
    onAir: [],
    live: { ...settings.live, on: false },
  };
}
