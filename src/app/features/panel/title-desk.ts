import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AnchorGrid } from './anchor-grid';
import { TextStyleEditor } from './text-style-editor';
import { WheelStep } from '../../core/livestrap/wheel.directive';
import {
  ANCHOR_GRID_OPTIONS,
  CUT_DURATION_MS,
  DEFAULT_DURATION_MS,
  LOGO_ACCEPT,
  LOGO_MAX_BYTES,
  MAX_DURATION_MS,
  SUBTITLE_FONT_OPTIONS,
  TEXT_WEIGHT_BOLD,
  TITLE_PX_W_MAX,
  TITLE_PX_W_MIN,
  TITLE_PX_X_MAX,
  TITLE_PX_X_MIN,
  TITLE_PX_Y_MAX,
  TITLE_PX_Y_MIN,
  TITLE_LIVE_PLACE,
  TITLE_STYLE_OPTIONS,
  TITLE_VARIANTS,
  WHEEL_MIN_FADE_MS,
  Anchor,
  TitleField,
  TitleStyleKey,
  TitleVariant,
} from '../../core/livestrap/livestrap.constants';
import {
  LayerDraft,
  Layout,
  SubtitleStyle,
  TitleAlign,
  TitleFieldMap,
  TitleItem,
  TitleSettings,
  TitleSlot,
  TitleVariantLayout,
} from '../../core/livestrap/livestrap.model';
import { LivestrapService } from '../../core/livestrap/livestrap.service';
import {
  clampTitleSlot,
  defaultTitleBackgroundLayout,
  defaultTitleVariantLayouts,
  type TitleLiveHistoryField,
  emptyTitleFields,
  emptyTitleSettings,
  isTitleVariant,
  readTitleLiveHistory,
  rememberTitleLiveLine,
  titleAirAfterItem,
  titleAirAfterLive,
  titleFieldsOf,
  titleItemFromFields,
  titleItemSummary,
  titleVariantDef,
} from '../../core/livestrap/title.util';
import {
  fontVhToDisplayPx,
  layoutAxisFromDisplayPx,
  layoutAxisToDisplayPx,
} from '../../core/livestrap/title-units.util';
import {
  anchorIgnoresAxis,
  anchorSideX,
  anchorSideY,
  isEmbeddedImageUrl,
  isLocalFilesystemPath,
} from '../../core/livestrap/livestrap.util';
import { NotificationService } from '../../core/notification/notification.service';
import { ConfirmService } from '../../ui/confirm-dialog/confirm.service';

export type TitleDeskTab = 'content' | 'text' | 'item' | 'settings';
type TitlePlaceKey = TitleVariant | typeof TITLE_LIVE_PLACE;

const BIG_TABS: readonly { value: TitleDeskTab; label: string }[] = [
  { value: 'content', label: 'Content' },
  { value: 'text', label: 'Text style' },
  { value: 'item', label: 'Item style' },
  { value: 'settings', label: 'Settings' },
];

/** What each text slot paints. Shown on the Text style page; do not guess new words here. */
const STYLE_MAPPING: readonly {
  key: TitleStyleKey;
  label: string;
  hint: string;
  uses: string;
}[] = [
  {
    key: TitleStyleKey.A,
    label: 'Primary',
    hint: 'Headline',
    uses: 'Headline on Strap, Name super, Credit, Name + source, Name stack, Story + locator and Live',
  },
  {
    key: TitleStyleKey.B,
    label: 'Secondary',
    hint: 'Subhead',
    uses: 'Subhead／Locator',
  },
  {
    key: TitleStyleKey.C,
    label: 'Accent',
    hint: 'Banner headline',
    uses: 'Banner Headline',
  },
];

const STYLE_COMPARE_ROWS = [
  'Font',
  'Size',
  'Color',
  'Tracking (em)',
  'Leading',
  'Stroke (em)',
  'Shadow (angle / distance / radius)',
] as const;

type StyleCompareRow = (typeof STYLE_COMPARE_ROWS)[number];

export interface TitleOverviewWord {
  label: string;
  anchor: string;
  x: string;
  y: string;
  width: number;
  align: string;
}

export interface TitleOverviewCard {
  value: TitlePlaceKey;
  label: string;
  bgAnchor: string;
  bgX: string;
  bgY: string;
  bgScale: number;
  words: TitleOverviewWord[];
}

import { Button } from '../../ui/button/button';
import { Icon } from '../../ui/icon/icon';
import { Segmented } from '../../ui/segmented/segmented';

@Component({
  selector: 'app-title-desk',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Button,
    Icon,
    Segmented,
    FormsModule,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
    WheelStep,
    AnchorGrid,
    TextStyleEditor,
  ],
  templateUrl: './title-desk.html',
  styleUrl: './title-desk.scss',
  host: { class: 'ls-title-desk' },
})
export class TitleDesk {
  private readonly livestrap = inject(LivestrapService);
  private readonly notification = inject(NotificationService);
  private confirm = inject(ConfirmService);
  private readonly layoutDefaults = defaultTitleVariantLayouts();

  readonly layer = input.required<LayerDraft>();
  readonly outline = input(false);
  readonly outlineChange = output<boolean>();
  /** Big tab is owned by the Layer desk so the Layer card "…" can open Settings. */
  readonly tab = input<TitleDeskTab>('content');
  readonly tabChange = output<TitleDeskTab>();

  readonly bigTabs = BIG_TABS;
  readonly variants = TITLE_VARIANTS;
  readonly placeOptions: readonly { value: TitlePlaceKey; label: string }[] = [
    ...TITLE_VARIANTS.map((row) => ({ value: row.value, label: row.label })),
    { value: TITLE_LIVE_PLACE, label: 'Live' },
  ];
  readonly styleOptions = TITLE_STYLE_OPTIONS;
  readonly styleMapping = STYLE_MAPPING;
  readonly styleCompareRows = STYLE_COMPARE_ROWS;
  readonly anchors = ANCHOR_GRID_OPTIONS;
  readonly logoAccept = LOGO_ACCEPT;
  readonly slotXMin = TITLE_PX_X_MIN;
  readonly slotXMax = TITLE_PX_X_MAX;
  readonly slotYMin = TITLE_PX_Y_MIN;
  readonly slotYMax = TITLE_PX_Y_MAX;
  readonly slotWidthMin = TITLE_PX_W_MIN;
  readonly slotWidthMax = TITLE_PX_W_MAX;
  readonly cutMs = CUT_DURATION_MS;
  readonly maxDurationMs = MAX_DURATION_MS;
  readonly wheelMinMs = WHEEL_MIN_FADE_MS;
  readonly summary = titleItemSummary;
  readonly liveKey = TITLE_LIVE_PLACE;
  readonly storyKey = TitleVariant.StoryLocator;
  readonly monitorCollapsed = signal(false);

  variant: TitleVariant = TitleVariant.Strap;
  fields: TitleFieldMap = emptyTitleFields();
  editingId: string | null = null;
  styleTab: TitleStyleKey = TitleStyleKey.A;
  placeVariant: TitlePlaceKey = TitleVariant.Strap;
  liveA = '';
  liveB = '';
  liveSource = '';
  readonly liveHistoryA = signal<readonly string[]>([]);
  readonly liveHistoryB = signal<readonly string[]>([]);
  readonly liveHistorySource = signal<readonly string[]>([]);

  private boundId = '';

  constructor() {
    effect(() => {
      const layer = this.layer();
      untracked(() => {
        if (layer.clientId === this.boundId) return;
        this.boundId = layer.clientId;
        this.resetComposer();
        this.placeVariant = TitleVariant.Strap;
        this.styleTab = TitleStyleKey.A;
        const live = layer.payload.title?.live;
        this.liveA = live?.a ?? '';
        this.liveB = live?.b ?? '';
        this.liveSource = live?.source ?? '';
        this.loadLiveHistory(layer.public_token);
      });
    });
  }

  title(): TitleSettings {
    const layer = this.layer();
    layer.payload.title ??= emptyTitleSettings();
    return layer.payload.title;
  }

  setTab(value: TitleDeskTab): void {
    this.tabChange.emit(value);
  }

  toggleMonitor(): void {
    this.monitorCollapsed.update((value) => !value);
  }

  // ---- Content: Queue + composer ----

  onComposerVariant(value: string): void {
    if (isTitleVariant(value)) this.variant = value;
  }

  composerFields() {
    return titleVariantDef(this.variant).fields;
  }

  isOn(item: TitleItem): boolean {
    return this.title().onAir.includes(item.id);
  }

  pushItem(event?: Event): void {
    event?.preventDefault();
    const title = this.title();
    const item = titleItemFromFields(
      this.editingId ?? crypto.randomUUID(),
      this.variant,
      this.fields,
    );
    if (!item) return;
    title.items = this.editingId
      ? title.items.map((row) => (row.id === item.id ? item : row))
      : [...title.items, item];
    this.resetComposer();
    this.saveContent();
  }

  beginEdit(item: TitleItem, event: Event): void {
    event.stopPropagation();
    this.editingId = item.id;
    this.variant = item.variant;
    this.fields = titleFieldsOf(item);
  }

  cancelEdit(): void {
    this.resetComposer();
  }

  toggleItem(item: TitleItem): void {
    const title = this.title();
    const next = titleAirAfterItem(title, item, !this.isOn(item));
    void this.livestrap.setTitleAir(this.layer().clientId, next.onAir, next.live);
  }

  removeItem(item: TitleItem, event: Event): void {
    event.stopPropagation();
    const title = this.title();
    title.items = title.items.filter((row) => row.id !== item.id);
    if (this.editingId === item.id) this.resetComposer();
    if (title.onAir.includes(item.id)) {
      const next = titleAirAfterItem(title, item, false);
      void this.livestrap.setTitleAir(this.layer().clientId, next.onAir, next.live);
    }
    this.saveContent();
  }

  async clearAll(): Promise<void> {
    const title = this.title();
    if (title.items.length === 0) return;
    const confirmed = await this.confirm.confirm({
      title: 'Clear all title items',
      message: 'Clear all title items?',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!confirmed) return;
    title.items = [];
    this.resetComposer();
    void this.livestrap.setTitleAir(this.layer().clientId, [], title.live);
    this.saveContent();
  }

  onDrop(event: CdkDragDrop<TitleItem[]>): void {
    if (event.previousIndex === event.currentIndex) return;
    const title = this.title();
    const items = [...title.items];
    moveItemInArray(items, event.previousIndex, event.currentIndex);
    title.items = items;
    this.saveContent();
  }

  // ---- Content: Live bar ----

  pushLive(field: TitleLiveHistoryField, event?: Event): void {
    event?.preventDefault();
    const title = this.title();
    const value =
      field === 'a' ? this.liveA : field === 'b' ? this.liveB : this.liveSource;
    const trimmed = value.trim();
    const live = { ...title.live, [field]: trimmed };
    const next = titleAirAfterLive(title, live);
    void this.livestrap.setTitleAir(this.layer().clientId, next.onAir, next.live);
    if (!trimmed) return;
    const history = rememberTitleLiveLine(this.layer().public_token, field, trimmed);
    this.liveHistoryA.set(history.a);
    this.liveHistoryB.set(history.b);
    this.liveHistorySource.set(history.source);
  }

  liveHistoryListId(field: TitleLiveHistoryField): string {
    return `cg-live-history-${this.layer().public_token}-${field}`;
  }

  /** Blank one Live field and take that line off air in the same step as Push. */
  clearLive(field: TitleLiveHistoryField): void {
    if (field === 'a') this.liveA = '';
    else if (field === 'b') this.liveB = '';
    else this.liveSource = '';
    this.pushLive(field);
  }

  private loadLiveHistory(layerKey: string): void {
    const history = readTitleLiveHistory(layerKey);
    this.liveHistoryA.set(history.a);
    this.liveHistoryB.set(history.b);
    this.liveHistorySource.set(history.source);
  }

  toggleLive(): void {
    const title = this.title();
    const next = titleAirAfterLive(title, { ...title.live, on: !title.live.on });
    void this.livestrap.setTitleAir(this.layer().clientId, next.onAir, next.live);
  }

  // ---- Text style ----

  onStyleTab(value: TitleStyleKey): void {
    this.styleTab = value;
  }

  styleOf(key: TitleStyleKey): SubtitleStyle {
    return this.title().styles[key];
  }

  styleMap(key: TitleStyleKey) {
    return this.styleMapping.find((row) => row.key === key) ?? this.styleMapping[0];
  }

  /** The two slots that are not being edited, e.g. "Secondary 32.4px #ffffff／Accent 60.5px #ff2d2d". */
  otherStylesBrief(): string {
    return this.styleMapping
      .filter((row) => row.key !== this.styleTab)
      .map((row) => {
        const style = this.styleOf(row.key);
        return `${row.label} ${this.sizeLabel(style)} ${this.colorLabel(style)}`;
      })
      .join('／');
  }

  styleCell(key: TitleStyleKey, row: StyleCompareRow): string {
    const style = this.styleOf(key);
    switch (row) {
      case 'Font':
        return this.fontLabel(style);
      case 'Size':
        return `${this.sizeLabel(style)}${style.fontWeight === TEXT_WEIGHT_BOLD ? ' Bold' : ''}`;
      case 'Color':
        return this.colorLabel(style);
      case 'Tracking (em)':
        return String(style.letterSpacing ?? 0.02);
      case 'Leading':
        return String(style.lineHeight ?? 1.1);
      case 'Stroke (em)':
        if (style.borderWidth === undefined) return '—';
        return style.borderWidth > 0
          ? `${style.borderWidth} ${style.borderColor ?? '#000000'}`
          : '0';
      default:
        if (style.shadowDistance === undefined && style.shadowRadius === undefined) {
          return '—';
        }
        return `${style.shadowAngle ?? 135} / ${style.shadowDistance ?? 0} / ${style.shadowRadius ?? 2}`;
    }
  }

  // ---- Item style ----

  onPlaceVariant(value: TitlePlaceKey): void {
    this.placeVariant = value;
  }

  placeFields() {
    return titleVariantDef(this.layoutVariant()).fields;
  }

  placeLabel(): string {
    return this.placeOptions.find((row) => row.value === this.placeVariant)?.label ?? '';
  }

  /** "Primary" / "Secondary" / "Accent" for the style slot a word paints with. */
  fieldStyleLabel(styleKey: TitleStyleKey): string {
    return this.styleMap(styleKey).label;
  }

  place(): TitleVariantLayout {
    return this.layoutOf(this.placeVariant);
  }

  elementSlot(field: TitleField): TitleSlot {
    const slots = this.place().slots;
    const found = slots[field];
    if (found) return found;
    const slot: TitleSlot = { ...this.fallbackSlot(this.layoutVariant(), field) };
    slots[field] = slot;
    return slot;
  }

  setSlotNumber(field: TitleField, key: 'x' | 'y' | 'width', value: number | null): void {
    if (value === null || !Number.isFinite(value)) return;
    const current = this.elementSlot(field);
    this.place().slots[field] = clampTitleSlot({ ...current, [key]: value }, current);
    this.saveContent();
  }

  onSlotAnchor(field: TitleField, anchor: Anchor): void {
    const current = this.elementSlot(field);
    this.place().slots[field] = { ...current, anchor };
    this.saveContent();
  }

  slotIgnores(field: TitleField, axis: 'x' | 'y'): boolean {
    return anchorIgnoresAxis(this.elementSlot(field).anchor)[axis];
  }

  slotAxisLabel(field: TitleField, axis: 'x' | 'y'): string {
    return this.axisLabel(this.elementSlot(field).anchor, axis);
  }

  setSlotAlign(field: TitleField, value: unknown): void {
    if (value !== 'left' && value !== 'center' && value !== 'right') return;
    const align: TitleAlign = value;
    const current = this.elementSlot(field);
    this.place().slots[field] = { ...current, align };
    this.saveContent();
  }

  // Background (display px, stored % or px in the layout's own unit)

  bgLayout(): Layout {
    return (
      this.place().background?.layout ??
      defaultTitleBackgroundLayout(this.layoutVariant())
    );
  }

  hasBackground(): boolean {
    return !!this.place().background?.imageUrl;
  }

  bgIgnores(axis: 'x' | 'y'): boolean {
    return anchorIgnoresAxis(this.bgLayout().anchor)[axis];
  }

  bgAxisLabel(axis: 'x' | 'y'): string {
    return this.axisLabel(this.bgLayout().anchor, axis);
  }

  bgPx(axis: 'x' | 'y'): number {
    return layoutAxisToDisplayPx(this.bgLayout(), axis);
  }

  setBgPx(axis: 'x' | 'y', px: number | null): void {
    if (px === null || !Number.isFinite(px)) return;
    const layout = this.ensureBackground();
    layout[axis] = layoutAxisFromDisplayPx(layout, axis, px);
    this.saveContent();
  }

  setBgScale(value: number | null): void {
    if (value === null || !Number.isFinite(value)) return;
    this.ensureBackground().scale = value;
    this.saveContent();
  }

  onBgAnchor(anchor: Anchor): void {
    this.ensureBackground().anchor = anchor;
    this.saveContent();
  }

  onBackgroundUrl(url: string): void {
    if (isLocalFilesystemPath(url) || isEmbeddedImageUrl(url)) {
      this.notification.handleError(
        'Image',
        'Use Choose local image or an http(s) URL.',
      );
      return;
    }
    const trimmed = url.trim();
    const place = this.place();
    if (!trimmed) {
      place.background = undefined;
      this.saveContent();
      return;
    }
    const layout = this.ensureBackground();
    place.background = {
      imageUrl: trimmed,
      ...(place.background?.fileName ? { fileName: place.background.fileName } : {}),
      layout,
    };
    this.saveContent();
  }

  async onBackgroundFile(event: Event): Promise<void> {
    const inputEl = event.target;
    if (!(inputEl instanceof HTMLInputElement)) return;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file) return;
    if (file.size > LOGO_MAX_BYTES) {
      this.notification.handleError('Image', 'File is larger than 1.5 MB.');
      return;
    }
    const url = await this.livestrap.uploadLogoImage(this.layer().public_token, file);
    if (!url) return;
    const layout = { ...this.bgLayout() };
    this.place().background = { imageUrl: url, fileName: file.name, layout };
    this.saveContent();
  }

  clearBackground(): void {
    this.place().background = undefined;
    this.saveContent();
  }

  // Outline + Fade

  isCut(): boolean {
    return (this.layer().payload.transition?.duration_ms ?? DEFAULT_DURATION_MS) === 0;
  }

  cueMs(): number {
    return this.layer().payload.transition?.duration_ms ?? DEFAULT_DURATION_MS;
  }

  onAppear(picked: string): void {
    const cut = picked === 'cut';
    const current = this.cueMs();
    this.layer().payload.transition = {
      duration_ms: cut ? 0 : current === 0 ? DEFAULT_DURATION_MS : current,
    };
    this.saveContent();
  }

  onCueMs(value: number): void {
    this.layer().payload.transition = { duration_ms: value };
    this.saveContent();
  }

  toggleOutline(): void {
    this.outlineChange.emit(!this.outline());
  }

  // Read-only overview of all nine places (does not create missing slots).

  overview(): TitleOverviewCard[] {
    return this.placeOptions.map((option) => {
      const layout = this.layoutOf(option.value);
      const variant = this.layoutVariantOf(option.value);
      const bg = layout.background?.layout ?? defaultTitleBackgroundLayout(variant);
      const bgIgnoresX = anchorIgnoresAxis(bg.anchor).x;
      const bgIgnoresY = anchorIgnoresAxis(bg.anchor).y;
      return {
        value: option.value,
        label: option.label,
        bgAnchor: this.anchorLabel(bg.anchor),
        bgX: bgIgnoresX ? '—' : String(layoutAxisToDisplayPx(bg, 'x')),
        bgY: bgIgnoresY ? '—' : String(layoutAxisToDisplayPx(bg, 'y')),
        bgScale: bg.scale,
        words: titleVariantDef(variant).fields.map((field) => {
          const slot = layout.slots[field.key] ?? this.fallbackSlot(variant, field.key);
          const ignores = anchorIgnoresAxis(slot.anchor);
          return {
            label: field.label,
            anchor: this.anchorLabel(slot.anchor),
            x: ignores.x ? '—' : String(slot.x),
            y: ignores.y ? '—' : String(slot.y),
            width: slot.width,
            align: slot.align,
          };
        }),
      };
    });
  }

  saveContent(): void {
    this.livestrap.touchPreview();
    this.livestrap.schedulePersistLayerContent(this.layer().clientId);
  }

  private layoutOf(key: TitlePlaceKey): TitleVariantLayout {
    if (key === TITLE_LIVE_PLACE) return this.title().liveLayout;
    return this.title().variants[key];
  }

  private layoutVariantOf(key: TitlePlaceKey): TitleVariant {
    return key === TITLE_LIVE_PLACE ? TitleVariant.StoryLocator : key;
  }

  private layoutVariant(): TitleVariant {
    return this.layoutVariantOf(this.placeVariant);
  }

  private fallbackSlot(variant: TitleVariant, field: TitleField): TitleSlot {
    return (
      this.layoutDefaults[variant].slots[field] ?? {
        anchor: Anchor.BottomLeft,
        x: 64,
        y: 64,
        width: 640,
        align: 'left' as const,
      }
    );
  }

  private ensureBackground(): Layout {
    const place = this.place();
    if (!place.background) {
      place.background = {
        imageUrl: '',
        layout: defaultTitleBackgroundLayout(this.layoutVariant()),
      };
    }
    return place.background.layout;
  }

  private resetComposer(): void {
    this.editingId = null;
    this.variant = TitleVariant.Strap;
    this.fields = emptyTitleFields();
  }

  private axisLabel(anchor: Anchor, axis: 'x' | 'y'): string {
    if (axis === 'x') {
      const side = anchorSideX(anchor);
      return side === 'center' ? 'X · centered' : `From ${side} (px)`;
    }
    const side = anchorSideY(anchor);
    return side === 'center' ? 'Y · centered' : `From ${side} (px)`;
  }

  private anchorLabel(anchor: Anchor): string {
    return this.anchors.find((row) => row.value === anchor)?.label ?? anchor;
  }

  private sizeLabel(style: SubtitleStyle): string {
    return `${fontVhToDisplayPx(style.fontSize ?? 3.5)}px`;
  }

  private colorLabel(style: SubtitleStyle): string {
    const color = style.color ?? '#ffffff';
    return style.gradientTo ? `${color} → ${style.gradientTo}` : color;
  }

  private fontLabel(style: SubtitleStyle): string {
    const family = style.fontFamily?.trim();
    if (!family) return 'Default (DFHei / JhengHei)';
    return SUBTITLE_FONT_OPTIONS.find((font) => font.value === family)?.label ?? family;
  }
}
