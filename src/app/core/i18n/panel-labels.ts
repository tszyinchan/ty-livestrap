import { Anchor, ElementType, TitleVariant } from '../livestrap/livestrap.constants';

const ELEMENT_KEYS: Record<ElementType, string> = {
  [ElementType.Logo]: 'panel.types.logo',
  [ElementType.Clock]: 'panel.types.clock',
  [ElementType.Title]: 'panel.types.title',
  [ElementType.Subtitle]: 'panel.types.subtitle',
  [ElementType.Breaking]: 'panel.types.breaking',
  [ElementType.Ticker]: 'panel.types.ticker',
  [ElementType.Weather]: 'panel.types.weather',
  [ElementType.Finance]: 'panel.types.finance',
};

const ANCHOR_KEYS: Record<Anchor, string> = {
  [Anchor.TopLeft]: 'panel.anchor.topLeft',
  [Anchor.TopCenter]: 'panel.anchor.topCenter',
  [Anchor.TopRight]: 'panel.anchor.topRight',
  [Anchor.CenterLeft]: 'panel.anchor.centerLeft',
  [Anchor.Center]: 'panel.anchor.center',
  [Anchor.CenterRight]: 'panel.anchor.centerRight',
  [Anchor.BottomLeft]: 'panel.anchor.bottomLeft',
  [Anchor.BottomCenter]: 'panel.anchor.bottomCenter',
  [Anchor.BottomRight]: 'panel.anchor.bottomRight',
};

const VARIANT_KEYS: Record<TitleVariant, string> = {
  [TitleVariant.Strap]: 'panel.title.variant.strap',
  [TitleVariant.NameSuper]: 'panel.title.variant.nameSuper',
  [TitleVariant.Credit]: 'panel.title.variant.credit',
  [TitleVariant.NameSource]: 'panel.title.variant.nameSource',
  [TitleVariant.NameStack]: 'panel.title.variant.nameStack',
  [TitleVariant.Banner]: 'panel.title.variant.banner',
  [TitleVariant.Locator]: 'panel.title.variant.locator',
  [TitleVariant.StoryLocator]: 'panel.title.variant.story',
};

/** Catalog field labels. The stored field key stays `a` / `b` / `c`. */
const FIELD_KEYS: Readonly<Record<string, string>> = {
  Index: 'panel.title.field.index',
  Headline: 'panel.title.field.headline',
  Name: 'panel.title.field.name',
  Title: 'panel.title.field.title',
  Role: 'panel.title.field.role',
  Source: 'panel.title.field.source',
  Label: 'panel.title.field.label',
  Subhead: 'panel.title.field.subhead',
  Locator: 'panel.title.field.locator',
};

const CLOCK_FORMAT_KEYS: Readonly<Record<string, string>> = {
  'HH:mm:ss': 'panel.clock.hhmmss',
  'HH:mm': 'panel.clock.hhmm',
  'hh:mm:ss a': 'panel.clock.ampmSeconds',
  'hh:mm a': 'panel.clock.ampm',
  'yyyy-MM-dd HH:mm:ss': 'panel.clock.dateTime',
  'yyyy-MM-dd HH:mm': 'panel.clock.dateMinutes',
  'yyyy-MM-dd': 'panel.clock.date',
  'y年M月d日': 'panel.clock.cjkDate',
  'y年M月d日 HH:mm:ss': 'panel.clock.cjkDateTime',
  'y年M月d日 EEEE HH:mm': 'panel.clock.cjkWeek',
  short: 'panel.clock.short',
  medium: 'panel.clock.medium',
  long: 'panel.clock.long',
  full: 'panel.clock.full',
  shortDate: 'panel.clock.shortDate',
  mediumDate: 'panel.clock.mediumDate',
  longDate: 'panel.clock.longDate',
  fullDate: 'panel.clock.fullDate',
  shortTime: 'panel.clock.shortTime',
  mediumTime: 'panel.clock.mediumTime',
  longTime: 'panel.clock.longTime',
  fullTime: 'panel.clock.fullTime',
};

const ZONE_KEYS: Readonly<Record<string, string>> = {
  '': 'panel.zone.local',
  'Asia/Hong_Kong': 'panel.zone.hongKong',
  'Asia/Taipei': 'panel.zone.taipei',
  'Asia/Tokyo': 'panel.zone.tokyo',
  'Asia/Seoul': 'panel.zone.seoul',
  'Asia/Singapore': 'panel.zone.singapore',
  'Asia/Shanghai': 'panel.zone.shanghai',
  UTC: 'panel.zone.utc',
  'Europe/London': 'panel.zone.london',
  'Europe/Paris': 'panel.zone.paris',
  'America/New_York': 'panel.zone.newYork',
  'America/Los_Angeles': 'panel.zone.losAngeles',
  'Australia/Sydney': 'panel.zone.sydney',
};

export function elementLabelKey(type: ElementType): string {
  return ELEMENT_KEYS[type];
}

/** Null when `type` is not a layer type the Panel knows. */
export function elementTypeKey(type: string): string | null {
  if (!Object.prototype.hasOwnProperty.call(ELEMENT_KEYS, type)) return null;
  return ELEMENT_KEYS[type as ElementType];
}

export function anchorKey(anchor: Anchor): string {
  return ANCHOR_KEYS[anchor];
}

export function titleVariantKey(variant: TitleVariant): string {
  return VARIANT_KEYS[variant];
}

export function titleFieldKey(label: string): string | null {
  return FIELD_KEYS[label] ?? null;
}

export function clockFormatKey(value: string): string | null {
  return CLOCK_FORMAT_KEYS[value] ?? null;
}

export function timeZoneKey(value: string): string | null {
  return ZONE_KEYS[value] ?? null;
}
