import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy, Component,
  ElementRef,
  HostListener,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChildren,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { ActivatedRoute, Router } from '@angular/router';
import { formatDateTime, formatNumber } from '../../core/i18n/format';
import { clockFormatKey, elementLabelKey, timeZoneKey } from '../../core/i18n/panel-labels';
import { toSignal } from '@angular/core/rxjs-interop';
import { FINANCE_BOARD, FINANCE_CYCLE } from '../../core/livestrap/finance.catalog';
import { WeatherPlace, WeatherService } from '../../core/livestrap/weather.service';
import { MixPreview } from '../../core/livestrap/mix-preview';
import { WheelSelect, WheelStep } from '../../core/livestrap/wheel.directive';
import {
  LayoutLengthKey,
  layoutLengthFromDisplayPx,
  layoutLengthToDisplayPx,
} from '../../core/livestrap/title-units.util';
import { AnchorGrid } from './anchor-grid';
import { NewsQueue } from './news-queue';
import { TitleDesk, TitleDeskTab } from './title-desk';
import {
  BREAKING_HEIGHT_DEFAULT,
  BREAKING_MAX_CHARS,
  BREAKING_SECONDS_MAX,
  BREAKING_SECONDS_MIN,
  CLOCK_FORMAT_CUSTOM,
  CLOCK_FORMAT_OPTIONS,
  CLOCK_LOCALE_OPTIONS,
  CLOCK_TIMEZONE_OPTIONS,
  WEATHER_UNIT_OPTIONS,
  DEFAULT_FINANCE_BACKGROUND_LAYOUT,
  DEFAULT_FINANCE_CRAWL_LAYOUT,
  DEFAULT_FINANCE_CYCLE_LAYOUT,
  DEFAULT_BUG_BACKGROUND_LAYOUT,
  CUT_DURATION_MS,
  DEFAULT_DURATION_MS,
  LAYER_LOOK_OPTIONS,
  LOGO_ACCEPT,
  LOGO_MAX_BYTES,
  MAX_DURATION_MS,
  SUBTITLE_ALIGN_OPTIONS,
  STAGE_REFERENCE_HEIGHT_PX,
  STAGE_REFERENCE_WIDTH_PX,
  TICKER_BOX_MIN,
  TICKER_FADE_WIDTH_MAX,
  TICKER_FADE_WIDTH_MIN,
  TICKER_GAP_MAX,
  TICKER_GAP_MIN,
  TICKER_SPEED_MAX,
  TICKER_SPEED_MIN,
  WHEEL_MIN_FADE_MS,
  DEFAULT_BREAKING_BACKGROUND_LAYOUT,
  DEFAULT_TICKER_BACKGROUND_LAYOUT,
  Anchor,
  ElementType,
  LayerLook,
  SubtitlePreset,
} from '../../core/livestrap/livestrap.constants';
import {
  BreakingSettings,
  ClockSettings,
  LayerDraft,
  Layout,
  NewsItem,
  SubtitleAlign,
  SubtitleStyle,
  TickerSettings,
  FinanceSettings,
  WeatherSettings,
} from '../../core/livestrap/livestrap.model';
import { LivestrapService } from '../../core/livestrap/livestrap.service';
import {
  clampBreakingSeconds,
  clampTickerBox,
  clampTickerFadeWidth,
  clampTickerGap,
  clampTickerSpeed,
  tickerLayoutPixels,
  clockFormatIsKnown,
  defaultBreakingStyle,
  defaultBugStyle,
  defaultFinanceStyle,
  defaultTickerStyle,
  emptyBreakingSettings,
  emptyClockSettings,
  emptyFinanceSettings,
  emptyTickerSettings,
  emptyWeatherSettings,
  wallClockToUtcMs,
  anchorIgnoresAxis,
  anchorSideX,
  anchorSideY,
  buildOverlayUrl,
  cueSubtitleIndex,
  innerDurationMs,
  isCut,
  isEmbeddedImageUrl,
  isLocalFilesystemPath,
  parseSubtitleScript,
  resolveSubtitleAlign,
  subtitlePresetOf,
  subtitleStyleOf,
} from '../../core/livestrap/livestrap.util';
import { NotificationService } from '../../core/notification/notification.service';
import { ConfirmService } from '../../ui/confirm-dialog/confirm.service';
import { TextStyleEditor } from './text-style-editor';
import { copyTextToClipboard } from '../../core/utils/copy-text.util';

interface CopyTargetOption {
  id: string;
  label: string;
}

const TITLE_DESK_TABS: readonly TitleDeskTab[] = ['content', 'text', 'item', 'settings'];

/**
 * What a Subtitle shows when a style field is absent (News / Show). Same numbers
 * the overlay falls back to, so the shared Style editor shows the effective value.
 */
const SUBTITLE_NEWS_DEFAULTS: Partial<SubtitleStyle> = {
  fontSize: 5.6,
  letterSpacing: 0.104,
  lineHeight: 1.15,
  scaleX: 1,
  scaleY: 1.11,
  color: '#ffffff',
  borderWidth: 0.12,
  borderColor: '#000000',
  shadowAngle: 135,
  shadowDistance: 0,
  shadowRadius: 2,
  shadowColor: '#000000',
};

const SUBTITLE_SHOW_DEFAULTS: Partial<SubtitleStyle> = {
  ...SUBTITLE_NEWS_DEFAULTS,
  fontSize: 7.2,
  letterSpacing: 0.06,
  scaleY: 1,
  color: '#fff6d8',
  borderWidth: 0.16,
  shadowDistance: 2,
};

import { Button } from '../../ui/button/button';
import { Icon } from '../../ui/icon/icon';
import { Segmented } from '../../ui/segmented/segmented';

@Component({
  selector: 'app-layer-desk',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Button,
    Icon,
    Segmented,
    FormsModule,
    TranslocoDirective,
    MixPreview,
    WheelSelect,
    WheelStep,
    AnchorGrid,
    TextStyleEditor,
    NewsQueue,
    TitleDesk,
    NgTemplateOutlet,
  ],
  templateUrl: './layer-desk.html',
  styleUrl: './layer-desk.scss',
})
export class LayerDesk implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private confirm = inject(ConfirmService);
  private notification = inject(NotificationService);
  private readonly weatherApi = inject(WeatherService);
  readonly livestrap = inject(LivestrapService);
  private readonly transloco = inject(TranslocoService);

  readonly Logo = ElementType.Logo;
  readonly Clock = ElementType.Clock;
  readonly Weather = ElementType.Weather;
  readonly Breaking = ElementType.Breaking;
  readonly Ticker = ElementType.Ticker;
  readonly Finance = ElementType.Finance;
  readonly financeBoard = FINANCE_BOARD;
  readonly financeIndices = FINANCE_CYCLE.filter((item) => item.kind === 'index');
  readonly financeRates = FINANCE_CYCLE.filter((item) => item.kind === 'fx');
  readonly Subtitle = ElementType.Subtitle;
  readonly Title = ElementType.Title;
  readonly breakingMaxChars = BREAKING_MAX_CHARS;
  readonly breakingSecondsMin = BREAKING_SECONDS_MIN;
  readonly breakingSecondsMax = BREAKING_SECONDS_MAX;
  readonly breakingHeightDefault = BREAKING_HEIGHT_DEFAULT;
  readonly tickerSpeedMin = TICKER_SPEED_MIN;
  readonly tickerSpeedMax = TICKER_SPEED_MAX;
  readonly tickerGapMin = TICKER_GAP_MIN;
  readonly tickerGapMax = TICKER_GAP_MAX;
  readonly tickerFadeMin = TICKER_FADE_WIDTH_MIN;
  readonly tickerFadeMax = TICKER_FADE_WIDTH_MAX;
  readonly tickerBoxMin = TICKER_BOX_MIN;
  readonly tickerBoxXMin = -STAGE_REFERENCE_WIDTH_PX;
  readonly tickerBoxYMin = -STAGE_REFERENCE_HEIGHT_PX;
  readonly tickerBoxXMax = STAGE_REFERENCE_WIDTH_PX;
  readonly tickerBoxYMax = STAGE_REFERENCE_HEIGHT_PX;
  readonly clockFormatCustom = CLOCK_FORMAT_CUSTOM;
  readonly clockDraft = signal('');
  readonly placeQuery = signal('');
  readonly placeResults = signal<WeatherPlace[]>([]);
  readonly clockFormats = computed(() => {
    this.transloco.activeLang();
    return CLOCK_FORMAT_OPTIONS.map((option) => ({
      value: option.value,
      label: this.transloco.translate(clockFormatKey(option.value) ?? option.label),
    }));
  });
  readonly clockLocales = computed(() => {
    this.transloco.activeLang();
    return CLOCK_LOCALE_OPTIONS.map((option) => ({
      value: option.value,
      label: this.transloco.translate(
        option.value === 'en' ? 'panel.layer.localeEn' : 'panel.layer.localeZh',
      ),
    }));
  });
  readonly clockZones = computed(() => {
    this.transloco.activeLang();
    return CLOCK_TIMEZONE_OPTIONS.map((option) => ({
      value: option.value,
      label: this.transloco.translate(timeZoneKey(option.value) ?? option.label),
    }));
  });
  readonly weatherUnits = computed(() => {
    this.transloco.activeLang();
    const keys = {
      alternate: 'panel.layer.unitAlternate',
      c: 'panel.layer.unitC',
      f: 'panel.layer.unitF',
    } as const;
    return WEATHER_UNIT_OPTIONS.map((option) => ({
      value: option.value,
      label: this.transloco.translate(keys[option.value]),
    }));
  });
  readonly lookOptions = computed(() => {
    this.transloco.activeLang();
    return LAYER_LOOK_OPTIONS.map((option) => ({
      value: option.value,
      label: this.transloco.translate(
        option.value === LayerLook.Mono ? 'panel.edit.mono' : 'panel.edit.color',
      ),
    }));
  });
  readonly alignOptions = computed(() => {
    this.transloco.activeLang();
    const keys = {
      left: 'panel.place.alignLeft',
      center: 'panel.place.alignCenter',
      right: 'panel.place.alignRight',
    } as const;
    return SUBTITLE_ALIGN_OPTIONS.map((option) => ({
      ...option,
      label: this.transloco.translate(keys[option.value]),
    }));
  });
  readonly fadeCutOptions = computed(() => {
    this.transloco.activeLang();
    return [
      { value: 'fade', label: this.transloco.translate('panel.edit.fade') },
      { value: 'cut', label: this.transloco.translate('panel.edit.cut') },
    ];
  });
  readonly clockModeOptions = computed(() => {
    this.transloco.activeLang();
    return [
      { value: 'live', label: this.transloco.translate('panel.layer.live') },
      { value: 'custom', label: this.transloco.translate('panel.layer.custom') },
    ];
  });
  readonly tickerDirectionOptions = computed(() => {
    this.transloco.activeLang();
    return [
      { value: 'horizontal', label: this.transloco.translate('panel.layer.left') },
      { value: 'vertical', label: this.transloco.translate('panel.layer.up') },
    ];
  });
  readonly financeModeOptions = computed(() => {
    this.transloco.activeLang();
    return [
      { value: 'crawl', label: this.transloco.translate('panel.layer.crawl') },
      { value: 'cycle', label: this.transloco.translate('panel.layer.oneByOne') },
    ];
  });
  readonly riseOptions = computed(() => {
    this.transloco.activeLang();
    return [
      { value: 'red', label: this.transloco.translate('panel.layer.redUp') },
      { value: 'green', label: this.transloco.translate('panel.layer.greenUp') },
    ];
  });
  readonly logoAccept = LOGO_ACCEPT;
  readonly scriptAccept = '.txt,.srt,text/plain,application/x-subrip';
  readonly cutMs = CUT_DURATION_MS;
  readonly maxDurationMs = MAX_DURATION_MS;
  readonly wheelMinMs = WHEEL_MIN_FADE_MS;
  /** Cue crossfade presets (Subtitle). */
  readonly cuePresets: readonly number[] = [200, 400, 800];
  readonly deskTabs = computed(() => {
    this.transloco.activeLang();
    return [
      { value: 'content', label: this.transloco.translate('panel.layer.content') },
      { value: 'style', label: this.transloco.translate('panel.layer.style') },
      { value: 'settings', label: this.transloco.translate('panel.layer.settings') },
    ];
  });
  readonly packageBackdrop = this.livestrap.packageBackdrop;
  /** Big tab (Content / Style / Settings). Title uses its own four; the Layer card "…" opens Settings. */
  readonly deskTab = signal<string>('content');
  /** 960 screens: hide the big monitor to save height. */
  readonly monitorCollapsed = signal(false);
  readonly copyTargetId = signal('');
  /** Unsaved package has no id yet; the dropdown still offers it. */
  private readonly copySelfId = 'self';
  quickInputText = '';
  /** Desk-only Logo placement guide (not saved / not on OBS). */
  readonly logoOutline = signal(false);
  private boundLayerKey = '';
  private lastCueFadeMs = DEFAULT_DURATION_MS;

  private readonly params = toSignal(this.route.paramMap, { requireSync: true });

  readonly layer = computed(() => {
    const id = this.params().get('layerId') ?? '';
    return this.livestrap.draftLayers().find((row) => row.clientId === id) ?? null;
  });

  /**
   * True when OBS really has this layer (Package output lists only visible
   * layers). Content edits on this desk are Live, so warn the operator.
   */
  readonly isLiveOnAir = computed(() => {
    const layer = this.layer();
    const id = layer?.id;
    if (!id) return false;
    const output = this.livestrap.onAirOutput();
    return !!output?.layers.some((row) => row.id === id);
  });

  private readonly queryParams = toSignal(this.route.queryParamMap, {
    requireSync: true,
  });
  private tabLayerId = '';

  /**
   * New layer → Content page. `?tab=settings` opens Settings once and is then cleared.
   * One effect so the reset and the request cannot race.
   */
  private readonly _syncTab = effect(() => {
    const clientId = this.params().get('layerId') ?? '';
    const wantsSettings = this.queryParams().get('tab') === 'settings';
    untracked(() => {
      if (clientId !== this.tabLayerId) {
        this.tabLayerId = clientId;
        this.deskTab.set('content');
      }
      if (!wantsSettings) return;
      this.deskTab.set('settings');
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { tab: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
    });
  });

  /** Re-sync the Clock draft / place search when the route layer changes. */
  private readonly _bindDesk = effect(() => {
    const clientId = this.params().get('layerId') ?? '';
    const layer =
      this.livestrap.draftLayers().find((row) => row.clientId === clientId) ?? null;
    const bindKey = layer
      ? `${layer.clientId}|${layer.id ?? ''}|${layer.element_type}`
      : `missing:${clientId}`;
    untracked(() => {
      if (bindKey === this.boundLayerKey) return;
      this.boundLayerKey = bindKey;
      this.syncClockDraft(layer);
      this.placeQuery.set('');
      this.placeResults.set([]);
    });
  });

  readonly copyTargets = computed((): CopyTargetOption[] => {
    const currentId = this.packageId;
    const selfId = currentId ?? this.copySelfId;
    const listed = this.livestrap
      .packages()
      .find((pkg) => pkg.id === currentId);
    const draftName = this.livestrap.draftItem()?.name?.trim() ?? '';
    this.transloco.activeLang();
    const selfName = (listed?.name ?? draftName).trim();
    const others = this.livestrap
      .packages()
      .filter((pkg) => pkg.id !== currentId);
    return [
      {
        id: selfId,
        label: selfName
          ? this.transloco.translate('panel.layer.thisPackage', { name: selfName })
          : this.transloco.translate('panel.layer.thisPackageBare'),
      },
      ...others.map((pkg) => ({
        id: pkg.id,
        label: pkg.name,
      })),
    ];
  });

  readonly copyWheelValues = computed(() => [
    '',
    ...this.copyTargets().map((pkg) => pkg.id),
  ]);

  private readonly queueRows =
    viewChildren<ElementRef<HTMLButtonElement>>('queueRow');

  private readonly _keepCueVisible = effect(() => {
    const rows = this.queueRows();
    const layer = this.layer();
    if (!layer || layer.element_type !== this.Subtitle) return;
    const i = layer.payload.index ?? layer.payload.cursor ?? 0;
    const node = rows[i]?.nativeElement;
    if (!node) return;
    requestAnimationFrame(() => this.scrollCueIntoView(node));
  });

  private scrollCueIntoView(node: HTMLButtonElement): void {
    const scroller = node.parentElement;
    if (!scroller) return;
    const scrollerBox = scroller.getBoundingClientRect();
    const nodeBox = node.getBoundingClientRect();
    const delta =
      nodeBox.top +
      nodeBox.height / 2 -
      (scrollerBox.top + scrollerBox.height / 2);
    const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    scroller.scrollTop = Math.min(
      max,
      Math.max(0, scroller.scrollTop + delta),
    );
  }

  get packageId(): string | null {
    const key = this.livestrap.draftKey();
    return typeof key === 'string' ? key : null;
  }

  @HostListener('window:keydown', ['$event'])
  onCueKeys(event: KeyboardEvent): void {
    if (this.layer()?.element_type !== this.Subtitle) return;
    const target = event.target;
    if (target instanceof HTMLElement) {
      const tag = target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (target.isContentEditable) return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      void this.cue(1);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      void this.cue(-1);
    }
  }

  ngOnInit(): void {
    void this.livestrap.fetchAllPackages();
  }

  elementLabel(type: ElementType): string {
    this.transloco.activeLang();
    return this.transloco.translate(elementLabelKey(type));
  }

  presetLabel(ms: number): string {
    this.transloco.activeLang();
    return this.transloco.translate('panel.layer.presetMs', {
      ms: formatNumber(ms, this.transloco.getActiveLang()),
    });
  }

  /** Localized readout beside the datetime-local control. The control value stays en-CA. */
  clockReadout(layer: LayerDraft): string {
    this.transloco.activeLang();
    const ms = wallClockToUtcMs(this.clockDraft(), this.clockOf(layer).timeZone);
    if (ms == null) return '';
    return formatDateTime(new Date(ms), this.transloco.getActiveLang(), this.clockOf(layer).timeZone);
  }

  subtitlePresetOf = subtitlePresetOf;

  /** Layer content is always Live: preview now, debounced DB write + publish. */
  touchPreview(): void {
    this.livestrap.touchPreview();
    const layer = this.layer();
    if (!layer) return;
    this.livestrap.schedulePersistLayerContent(layer.clientId);
  }

  toggleVisible(layer: LayerDraft): void {
    void this.livestrap.setLayerVisible(layer.clientId, !layer.visible);
  }

  isEmbeddedLogo(layer: LayerDraft): boolean {
    return isEmbeddedImageUrl(layer.payload.imageUrl);
  }

  onImageUrlChange(layer: LayerDraft): void {
    if (isLocalFilesystemPath(layer.payload.imageUrl)) {
      this.notification.handleError(this.transloco.translate('panel.errors.localPath'));
      layer.payload.imageUrl = '';
    } else if (isEmbeddedImageUrl(layer.payload.imageUrl)) {
      // Never allow a pasted data: URL — payload is sent to OBS on Save/cue
      // (and a 30s safety RPC). Use "Choose local image" (Storage URL).
      this.notification.handleError(this.transloco.translate('panel.errors.embedded'));
      layer.payload.imageUrl = '';
    }
    delete layer.payload.fileName;
    this.touchPreview();
  }

  async onLogoFile(layer: LayerDraft, event: Event): Promise<void> {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !input.files?.length) {
      return;
    }
    const file = input.files[0];
    input.value = '';
    if (!/^image\/(png|webp)$/.test(file.type)) {
      this.notification.handleError(this.transloco.translate('panel.errors.logoType'));
      return;
    }
    if (file.size > LOGO_MAX_BYTES) {
      this.notification.handleError(this.transloco.translate('panel.errors.logoSize'));
      return;
    }
    const url = await this.livestrap.uploadLogoImage(layer.public_token, file);
    if (!url) return; // cg.service already reported the error
    layer.payload.imageUrl = url;
    layer.payload.fileName = file.name;
    this.touchPreview();
  }

  cue(direction: 1 | -1): void {
    const layer = this.layer();
    if (!layer || layer.element_type !== this.Subtitle) return;
    const next = cueSubtitleIndex(
      layer.payload.lines,
      layer.payload.index,
      direction,
      layer.payload.cursor,
    );
    void this.livestrap.cueLayer(layer.clientId, next.index, next.cursor);
  }

  cueAt(index: number): void {
    const layer = this.layer();
    if (!layer || layer.element_type !== this.Subtitle) return;
    if (index < 0 || index >= layer.payload.lines.length) return;
    void this.livestrap.cueLayer(layer.clientId, index, index);
  }

  blankAir(): void {
    const layer = this.layer();
    if (!layer || layer.element_type !== this.Subtitle) return;
    void this.livestrap.cueLayer(layer.clientId, null, layer.payload.cursor);
  }

  async pasteScript(): Promise<void> {
    const layer = this.layer();
    if (!layer || layer.element_type !== this.Subtitle) return;
    try {
      const raw = await navigator.clipboard.readText();
      this.replaceScript(layer, raw);
    } catch (error: unknown) {
      this.notification.handleError(this.transloco.translate('panel.errors.clipboard'), error);
    }
  }

  onScriptFile(layer: LayerDraft, event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !input.files?.length) {
      return;
    }
    const file = input.files[0];
    input.value = '';
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        this.notification.handleError(this.transloco.translate('panel.errors.scriptRead'));
        return;
      }
      this.replaceScript(layer, reader.result);
    };
    reader.onerror = () =>
      this.notification.handleError(this.transloco.translate('panel.errors.scriptRead'));
    reader.readAsText(file);
  }

  private replaceScript(layer: LayerDraft, raw: string): void {
    const lines = parseSubtitleScript(raw);
    if (lines.length === 0) {
      this.notification.handleError(this.transloco.translate('panel.errors.scriptEmpty'));
      return;
    }
    void this.applySubtitlePayload(layer, lines, 0, 0);
  }

  private applySubtitlePayload(
    layer: LayerDraft,
    lines: string[],
    index: number | null,
    cursor: number,
  ): void {
    void this.livestrap.patchLayerPayload(layer.clientId, {
      ...layer.payload,
      lines: [...lines],
      index,
      cursor,
    });
  }

  async clearQueue(layer: LayerDraft): Promise<void> {
    if (layer.element_type !== this.Subtitle) return;
    if (layer.payload.lines.length === 0) return;
    const confirmed = await this.confirm.confirm({
      title: this.transloco.translate('panel.confirm.clearCaptions'),
      message: this.transloco.translate('panel.confirm.clearCaptionsMessage'),
      confirmLabel: this.transloco.translate('panel.confirm.delete'),
      destructive: true,
    });
    if (!confirmed) return;
    void this.applySubtitlePayload(layer, [], null, 0);
    this.notification.showSuccess(this.transloco.translate('panel.toast.queueCleared'));
  }

  onQuickInputEnter(event: Event, layer: LayerDraft): void {
    const keyEvent = event as KeyboardEvent;
    if (keyEvent.ctrlKey || keyEvent.metaKey) {
      event.preventDefault();
      this.airNowQuickText(layer);
    } else {
      event.preventDefault();
      this.appendQuickText(layer);
    }
  }

  appendQuickText(layer: LayerDraft): void {
    const text = this.quickInputText.trim();
    if (!text || layer.element_type !== this.Subtitle) return;
    const newLines = parseSubtitleScript(text);
    if (newLines.length === 0) return;
    const nextLines = [...layer.payload.lines, ...newLines];
    const currentIndex = layer.payload.index;
    const currentCursor =
      layer.payload.lines.length === 0 ? 0 : layer.payload.cursor;
    void this.applySubtitlePayload(
      layer,
      nextLines,
      currentIndex,
      currentCursor,
    );
    this.quickInputText = '';
  }

  insertQuickText(layer: LayerDraft): void {
    const text = this.quickInputText.trim();
    if (!text || layer.element_type !== this.Subtitle) return;
    const newLines = parseSubtitleScript(text);
    if (newLines.length === 0) return;
    if (layer.payload.lines.length === 0) {
      void this.applySubtitlePayload(layer, newLines, null, 0);
      this.quickInputText = '';
      return;
    }
    const currentActive =
      layer.payload.index ?? layer.payload.cursor ?? (layer.payload.lines.length - 1);
    const insertAt = Math.min(
      layer.payload.lines.length,
      Math.max(0, currentActive + 1),
    );
    const nextLines = [
      ...layer.payload.lines.slice(0, insertAt),
      ...newLines,
      ...layer.payload.lines.slice(insertAt),
    ];
    let nextIndex = layer.payload.index;
    if (nextIndex != null && nextIndex >= insertAt) {
      nextIndex += newLines.length;
    }
    void this.applySubtitlePayload(layer, nextLines, nextIndex, insertAt);
    this.quickInputText = '';
  }

  airNowQuickText(layer: LayerDraft): void {
    const text = this.quickInputText.trim();
    if (!text || layer.element_type !== this.Subtitle) return;
    const newLines = parseSubtitleScript(text);
    if (newLines.length === 0) return;
    if (layer.payload.lines.length === 0) {
      void this.applySubtitlePayload(layer, newLines, 0, 0);
      this.quickInputText = '';
      return;
    }
    const currentActive =
      layer.payload.index ?? layer.payload.cursor ?? (layer.payload.lines.length - 1);
    const insertAt = Math.min(
      layer.payload.lines.length,
      Math.max(0, currentActive + 1),
    );
    const nextLines = [
      ...layer.payload.lines.slice(0, insertAt),
      ...newLines,
      ...layer.payload.lines.slice(insertAt),
    ];
    void this.applySubtitlePayload(layer, nextLines, insertAt, insertAt);
    this.quickInputText = '';
  }

  cueDurationMs(layer: LayerDraft): number {
    return innerDurationMs(layer.payload);
  }

  isCueCut(layer: LayerDraft): boolean {
    return isCut(this.cueDurationMs(layer));
  }

  setCueCut(layer: LayerDraft): void {
    const current = this.cueDurationMs(layer);
    if (current > this.cutMs) {
      this.lastCueFadeMs = current;
    }
    void this.livestrap.patchLayerTransition(layer.clientId, this.cutMs);
  }

  setCueFade(layer: LayerDraft): void {
    if (!this.isCueCut(layer)) return;
    void this.livestrap.patchLayerTransition(layer.clientId, this.lastCueFadeMs);
  }

  onCueDurationMsChange(layer: LayerDraft, value: number | string): void {
    void this.livestrap.patchLayerTransition(layer.clientId, value);
  }

  setLayerLook(look: LayerLook): void {
    const layer = this.layer();
    if (!layer) return;
    layer.look = look;
    this.touchPreview();
  }

  /** Anchor 3×3 grid (the cell position is the Stage position). */
  setAnchor(layer: LayerDraft, value: Anchor): void {
    layer.layout.anchor = value;
    // X / Y keep their meaning (inset from the Anchor edge), so nothing is
    // rewritten here. Subtitle Alignment follows the Anchor's side once; the
    // operator can still pick any other combination afterwards.
    if (layer.element_type === this.Subtitle || this.isBug(layer)) {
      this.getSubtitleStyle(layer).textAlign = anchorSideX(value);
    }
    this.touchPreview();
  }

  /** True when the Anchor centres this axis and X / Y is ignored. */
  ignoresAxis(layer: LayerDraft, axis: 'x' | 'y'): boolean {
    return anchorIgnoresAxis(layer.layout.anchor)[axis];
  }

  /** Label that says which edge X / Y is measured from (always px). */
  placeAxisLabel(layer: LayerDraft, axis: 'x' | 'y'): string {
    return this.axisLabel(layer.layout, axis);
  }

  private axisLabel(layout: Layout, axis: 'x' | 'y'): string {
    this.transloco.activeLang();
    if (axis === 'x') {
      const side = anchorSideX(layout.anchor);
      if (side === 'center') return this.transloco.translate('panel.place.xCenterPx');
      return this.transloco.translate(
        side === 'left' ? 'panel.place.fromLeft' : 'panel.place.fromRight',
      );
    }
    const side = anchorSideY(layout.anchor);
    if (side === 'center') return this.transloco.translate('panel.place.yCenterPx');
    return this.transloco.translate(
      side === 'top' ? 'panel.place.fromTop' : 'panel.place.fromBottom',
    );
  }

  // ---- Place in px: stored % / px stays as is; the display converts, writes happen on edit only ----

  /** Layout length shown in px (X and width use the Stage width, Y and height its height). */
  placePx(layout: Layout, key: LayoutLengthKey, fallback = 0): number {
    return layoutLengthToDisplayPx(layout, key, layout[key] ?? fallback);
  }

  setPlacePx(layout: Layout, key: LayoutLengthKey, px: number | null): void {
    if (px === null || !Number.isFinite(px)) return;
    layout[key] = layoutLengthFromDisplayPx(layout, key, px);
    this.touchPreview();
  }

  /** Breaking text-box height: stored default is 54 (% of Stage height). */
  breakingHeightPx(layer: LayerDraft): number {
    return this.placePx(layer.layout, 'height', this.breakingHeightDefault);
  }

  /** Stored clamp 8–90 expressed in px for this layout's unit. */
  breakingHeightLimitPx(layer: LayerDraft, edge: 'min' | 'max'): number {
    return layoutLengthToDisplayPx(
      layer.layout,
      'height',
      edge === 'min' ? 8 : 90,
    );
  }

  /** Background layout without creating one while rendering. */
  backgroundView(layer: LayerDraft): Layout {
    return layer.payload.background?.layout ?? this.backgroundDefault(layer);
  }

  backgroundPx(layer: LayerDraft, key: 'x' | 'y'): number {
    return this.placePx(this.backgroundView(layer), key);
  }

  setBackgroundPx(layer: LayerDraft, key: 'x' | 'y', px: number | null): void {
    if (px === null || !Number.isFinite(px)) return;
    this.setPlacePx(this.backgroundLayout(layer), key, px);
  }

  setBackgroundScale(layer: LayerDraft, value: number | null): void {
    if (value === null || !Number.isFinite(value)) return;
    this.backgroundLayout(layer).scale = value;
    this.touchPreview();
  }

  setLayoutScale(layer: LayerDraft, value: number | null): void {
    if (value === null || !Number.isFinite(value)) return;
    layer.layout.scale = value;
    this.touchPreview();
  }

  subtitleAlign(layer: LayerDraft): SubtitleAlign {
    return resolveSubtitleAlign(
      this.getSubtitleStyle(layer),
      layer.layout.anchor,
    );
  }

  onAlignToggle(layer: LayerDraft, picked: string): void {
    if (picked !== 'left' && picked !== 'center' && picked !== 'right') return;
    this.getSubtitleStyle(layer).textAlign = picked;
    this.touchPreview();
  }

  onLayerLookToggle(picked: string): void {
    const value = picked;
    if (value === LayerLook.Color || value === LayerLook.Mono) {
      this.setLayerLook(value);
    }
  }

  onCueAppearToggle(layer: LayerDraft, picked: string): void {
    if (picked === 'cut') this.setCueCut(layer);
    else this.setCueFade(layer);
  }

  ensureCustomPreset(layer: LayerDraft): void {
    if (layer.element_type !== this.Subtitle) return;
    if (layer.payload.style?.preset !== SubtitlePreset.Custom) {
      layer.payload.style = {
        ...subtitleStyleOf(layer.payload),
        preset: SubtitlePreset.Custom,
      };
    }
  }

  onStyleFieldChange(layer: LayerDraft): void {
    this.ensureCustomPreset(layer);
    this.touchPreview();
  }

  getSubtitleStyle(layer: LayerDraft): SubtitleStyle {
    if (!layer.payload.style) {
      layer.payload.style = { preset: SubtitlePreset.News };
    }
    return layer.payload.style;
  }

  isPreset(preset: SubtitlePreset | 'news' | 'show' | 'custom'): boolean {
    const layer = this.layer();
    return !!layer && subtitlePresetOf(layer.payload) === preset;
  }

  /** Effective Subtitle values behind absent fields, so the shared editor shows what airs. */
  subtitleDefaults(): Partial<SubtitleStyle> {
    return this.isPreset(SubtitlePreset.Show)
      ? SUBTITLE_SHOW_DEFAULTS
      : SUBTITLE_NEWS_DEFAULTS;
  }

  /** The shared Style editor changed a Subtitle field (flips News / Show to Custom). */
  onSubtitleStyleChanged(layer: LayerDraft): void {
    this.onStyleFieldChange(layer);
  }

  // ---- Big tabs ----

  /** Content / Style / Settings for every Layer except Title. */
  genericTab = computed(() => {
    const tab = this.deskTab();
    return tab === 'style' || tab === 'settings' ? tab : 'content';
  });

  /** Title's own four tabs. */
  titleTab = computed((): TitleDeskTab => {
    const tab = this.deskTab();
    return TITLE_DESK_TABS.find((value) => value === tab) ?? 'content';
  });

  setDeskTab(value: string): void {
    this.deskTab.set(value);
  }

  toggleMonitor(): void {
    this.monitorCollapsed.update((value) => !value);
  }

  /** Subtitle (Cue list), Breaking and Ticker (Queue). Logo / Clock / Weather have none. */
  hasQueue(layer: LayerDraft): boolean {
    return layer.element_type === this.Subtitle || this.isNews(layer);
  }

  onClockLocale(layer: LayerDraft, picked: string): void {
    if (picked !== 'zh-Hant' && picked !== 'en') return;
    this.clockOf(layer).locale = picked;
    this.touchPreview();
  }

  onWeatherUnit(layer: LayerDraft, picked: string): void {
    if (
      picked !== 'alternate' &&
      picked !== 'c' &&
      picked !== 'f'
    ) {
      return;
    }
    this.weatherOf(layer).unitMode = picked;
    this.touchPreview();
  }

  async copyToPackage(): Promise<void> {
    const layer = this.layer();
    const targetId = this.copyTargetId();
    if (!layer || !targetId) return;
    if (targetId === (this.packageId ?? this.copySelfId)) {
      const copy = this.livestrap.duplicateLayerInDraft(layer);
      if (!copy) return;
      const id = this.packageId;
      await this.router.navigate(
        id
          ? ['/panel', id, 'layer', copy.clientId]
          : ['/panel'],
      );
      return;
    }
    await this.livestrap.copyLayerToPackage(layer, targetId);
  }

  layerOutputUrl(layer: LayerDraft): string {
    if (!this.packageId) return '';
    return buildOverlayUrl(layer.public_token, window.location);
  }

  async copyLayerOutput(layer: LayerDraft): Promise<void> {
    const url = this.layerOutputUrl(layer);
    if (!url) {
      this.notification.handleError(this.transloco.translate('panel.errors.layerOutputFirst'));
      return;
    }
    try {
      await copyTextToClipboard(url);
      this.notification.showSuccess(this.transloco.translate('panel.toast.layerObsCopied'));
    } catch (error: unknown) {
      this.notification.handleError(this.transloco.translate('panel.errors.copyFailed'), error);
    }
  }

  isBug(layer: LayerDraft): boolean {
    return layer.element_type === this.Clock || layer.element_type === this.Weather;
  }

  isNews(layer: LayerDraft): boolean {
    return layer.element_type === this.Breaking || layer.element_type === this.Ticker;
  }

  newsItems(layer: LayerDraft): NewsItem[] {
    return layer.payload.items ?? [];
  }

  onNewsItems(layer: LayerDraft, items: NewsItem[]): void {
    layer.payload.items = items;
    this.touchPreview();
  }

  breakingOf(layer: LayerDraft): BreakingSettings {
    layer.payload.breaking ??= emptyBreakingSettings();
    return layer.payload.breaking;
  }

  tickerOf(layer: LayerDraft): TickerSettings {
    layer.payload.ticker ??= emptyTickerSettings();
    if (
      layer.payload.ticker.direction !== 'horizontal' &&
      layer.payload.ticker.direction !== 'vertical'
    ) {
      layer.payload.ticker.direction = 'horizontal';
    }
    return layer.payload.ticker;
  }

  tickerPx(layer: LayerDraft): Layout {
    return tickerLayoutPixels(layer.layout);
  }

  onTickerDirection(layer: LayerDraft, picked: string): void {
    const value = picked;
    if (value !== 'horizontal' && value !== 'vertical') return;
    this.tickerOf(layer).direction = value;
    this.touchPreview();
  }

  onTickerBox(
    layer: LayerDraft,
    axis: 'x' | 'y' | 'width' | 'height',
    value: number,
  ): void {
    const box = tickerLayoutPixels(layer.layout);
    layer.layout = { ...box, [axis]: clampTickerBox(axis, value) };
    this.touchPreview();
  }

  financeOf(layer: LayerDraft): FinanceSettings {
    layer.payload.finance ??= emptyFinanceSettings();
    return layer.payload.finance;
  }

  financeCycleOn(layer: LayerDraft, id: string): boolean {
    return this.financeOf(layer).cycleIds.includes(id);
  }

  financeBoardOn(layer: LayerDraft, id: string): boolean {
    const ids = this.financeOf(layer).boardIds;
    if (!ids) return true;
    return ids.includes(id);
  }

  toggleFinanceBoard(layer: LayerDraft, id: string): void {
    const finance = this.financeOf(layer);
    const current = finance.boardIds ?? FINANCE_BOARD.map((item) => item.id);
    const picked = new Set(current);
    if (picked.has(id)) picked.delete(id);
    else picked.add(id);
    finance.boardIds = FINANCE_BOARD.filter((item) => picked.has(item.id)).map(
      (item) => item.id,
    );
    this.touchPreview();
  }

  onFinanceMode(layer: LayerDraft, picked: string): void {
    const value = picked;
    if (value !== 'crawl' && value !== 'cycle') return;
    const finance = this.financeOf(layer);
    if (finance.mode === value) return;
    finance.mode = value;
    layer.layout =
      value === 'cycle'
        ? { ...DEFAULT_FINANCE_CYCLE_LAYOUT }
        : { ...DEFAULT_FINANCE_CRAWL_LAYOUT };
    this.touchPreview();
  }

  onFinanceSeconds(layer: LayerDraft, value: number): void {
    this.financeOf(layer).secondsPerItem = clampBreakingSeconds(value);
    this.touchPreview();
  }

  onFinanceSpeed(layer: LayerDraft, value: number): void {
    this.financeOf(layer).speed = clampTickerSpeed(value);
    this.touchPreview();
  }

  onFinanceGap(layer: LayerDraft, value: number): void {
    this.financeOf(layer).gap = clampTickerGap(value);
    this.touchPreview();
  }

  onFinanceFadeWidth(layer: LayerDraft, value: number): void {
    this.financeOf(layer).fadeWidth = clampTickerFadeWidth(value);
    this.touchPreview();
  }

  toggleFinanceFade(layer: LayerDraft, side: 'left' | 'right'): void {
    const finance = this.financeOf(layer);
    if (side === 'left') finance.fadeLeft = !finance.fadeLeft;
    else finance.fadeRight = !finance.fadeRight;
    this.touchPreview();
  }

  toggleFinanceCycle(layer: LayerDraft, id: string): void {
    const finance = this.financeOf(layer);
    const picked = new Set(finance.cycleIds);
    if (picked.has(id)) picked.delete(id);
    else picked.add(id);
    finance.cycleIds = FINANCE_CYCLE.filter((item) => picked.has(item.id)).map(
      (item) => item.id,
    );
    this.touchPreview();
  }

  onFinanceRise(layer: LayerDraft, picked: string): void {
    if (picked !== 'red' && picked !== 'green') return;
    this.financeOf(layer).rise = picked;
    this.touchPreview();
  }

  financeStyle(layer: LayerDraft): SubtitleStyle {
    layer.payload.style ??= defaultFinanceStyle();
    return layer.payload.style;
  }

  newsStyle(layer: LayerDraft): SubtitleStyle {
    if (!layer.payload.style) {
      layer.payload.style =
        layer.element_type === this.Ticker ? defaultTickerStyle() : defaultBreakingStyle();
    }
    return layer.payload.style;
  }

  onBreakingSeconds(layer: LayerDraft, value: number): void {
    this.breakingOf(layer).secondsPerItem = clampBreakingSeconds(value);
    this.touchPreview();
  }

  onTickerSpeed(layer: LayerDraft, value: number): void {
    this.tickerOf(layer).speed = clampTickerSpeed(value);
    this.touchPreview();
  }

  onTickerGap(layer: LayerDraft, value: number): void {
    this.tickerOf(layer).gap = clampTickerGap(value);
    this.touchPreview();
  }

  onTickerFadeWidth(layer: LayerDraft, value: number): void {
    this.tickerOf(layer).fadeWidth = clampTickerFadeWidth(value);
    this.touchPreview();
  }

  toggleTickerFade(layer: LayerDraft, side: 'left' | 'right'): void {
    const ticker = this.tickerOf(layer);
    if (side === 'left') ticker.fadeLeft = !ticker.fadeLeft;
    else ticker.fadeRight = !ticker.fadeRight;
    this.touchPreview();
  }

  bugStyle(layer: LayerDraft): SubtitleStyle {
    layer.payload.style ??= defaultBugStyle();
    return layer.payload.style;
  }

  clockOf(layer: LayerDraft): ClockSettings {
    layer.payload.clock ??= emptyClockSettings();
    return layer.payload.clock;
  }

  weatherOf(layer: LayerDraft): WeatherSettings {
    layer.payload.weather ??= emptyWeatherSettings();
    const weather = layer.payload.weather;
    if (weather.gapHum == null) weather.gapHum = 0.45;
    if (weather.gapIcon == null) weather.gapIcon = 0.35;
    return weather;
  }

  backgroundLayout(layer: LayerDraft): Layout {
    if (!layer.payload.background) {
      layer.payload.background = {
        imageUrl: '',
        layout: { ...this.backgroundDefault(layer) },
      };
    }
    return layer.payload.background.layout;
  }

  private backgroundDefault(layer: LayerDraft): Layout {
    if (layer.element_type === this.Breaking) {
      return { ...DEFAULT_BREAKING_BACKGROUND_LAYOUT };
    }
    if (layer.element_type === this.Ticker) {
      return { ...DEFAULT_TICKER_BACKGROUND_LAYOUT };
    }
    if (layer.element_type === this.Finance) {
      return { ...DEFAULT_FINANCE_BACKGROUND_LAYOUT };
    }
    return { ...DEFAULT_BUG_BACKGROUND_LAYOUT };
  }

  hasBackground(layer: LayerDraft): boolean {
    return !!layer.payload.background?.imageUrl;
  }

  clearBackground(layer: LayerDraft): void {
    layer.payload.background = undefined;
    this.touchPreview();
  }

  onBackgroundUrl(layer: LayerDraft, url: string): void {
    const layout = this.backgroundLayout(layer);
    if (!layer.payload.background) return;
    if (isLocalFilesystemPath(url) || isEmbeddedImageUrl(url)) {
      this.notification.handleError(this.transloco.translate('panel.errors.imageUrl'));
      layer.payload.background.imageUrl = '';
      return;
    }
    layer.payload.background.imageUrl = url.trim();
    layer.payload.background.layout = layout;
    if (!layer.payload.background.imageUrl) layer.payload.background = undefined;
    this.touchPreview();
  }

  async onBackgroundFile(layer: LayerDraft, event: Event): Promise<void> {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > LOGO_MAX_BYTES) {
      this.notification.handleError(this.transloco.translate('panel.errors.imageSize'));
      return;
    }
    const url = await this.livestrap.uploadLogoImage(layer.public_token, file);
    if (!url) return;
    layer.payload.background = {
      imageUrl: url,
      fileName: file.name,
      layout: layer.payload.background?.layout ?? { ...this.backgroundDefault(layer) },
    };
    this.touchPreview();
  }

  onBackgroundAnchor(layer: LayerDraft, value: Anchor): void {
    this.backgroundLayout(layer).anchor = value;
    this.touchPreview();
  }

  backgroundIgnores(layer: LayerDraft, axis: 'x' | 'y'): boolean {
    return anchorIgnoresAxis(this.backgroundView(layer).anchor)[axis];
  }

  backgroundAxisLabel(layer: LayerDraft, axis: 'x' | 'y'): string {
    return this.axisLabel(this.backgroundView(layer), axis);
  }

  clockFormatValue(layer: LayerDraft): string {
    const format = this.clockOf(layer).format;
    return clockFormatIsKnown(format) ? format : this.clockFormatCustom;
  }

  onClockFormat(layer: LayerDraft, value: string): void {
    if (value === this.clockFormatCustom) {
      if (clockFormatIsKnown(this.clockOf(layer).format)) {
        this.clockOf(layer).format = '';
      }
      this.touchPreview();
      return;
    }
    this.clockOf(layer).format = value;
    this.touchPreview();
  }

  onClockMode(layer: LayerDraft, picked: string): void {
    if (picked !== 'live' && picked !== 'custom') return;
    this.clockOf(layer).mode = picked;
    this.touchPreview();
  }

  useClockNow(layer: LayerDraft): void {
    this.clockDraft.set(this.formatWallClock(Date.now(), this.clockOf(layer).timeZone));
  }

  async pushClock(layer: LayerDraft): Promise<void> {
    const settings = this.clockOf(layer);
    const ms = wallClockToUtcMs(this.clockDraft(), settings.timeZone);
    if (ms == null) {
      this.notification.handleError(this.transloco.translate('panel.errors.clockFull'));
      return;
    }
    settings.mode = 'custom';
    settings.customBaseMs = ms;
    settings.customPushedAtMs = Date.now();
    this.touchPreview();
    await this.livestrap.flushPendingLayerContent();
  }

  async searchPlaces(): Promise<void> {
    const results = await this.weatherApi.search(this.placeQuery());
    this.placeResults.set(results);
  }

  pickPlace(layer: LayerDraft, place: WeatherPlace): void {
    this.weatherOf(layer).location = {
      name: place.name,
      lat: place.lat,
      lon: place.lon,
    };
    this.placeQuery.set(place.label);
    this.placeResults.set([]);
    this.touchPreview();
  }

  private syncClockDraft(layer: LayerDraft | null): void {
    if (!layer || layer.element_type !== this.Clock) {
      this.clockDraft.set('');
      return;
    }
    const settings = layer.payload.clock ?? emptyClockSettings();
    const ms = settings.customBaseMs ?? Date.now();
    this.clockDraft.set(this.formatWallClock(ms, settings.timeZone));
  }

  private formatWallClock(ms: number, timeZone: string): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timeZone || undefined,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date(ms));
    const read = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((part) => part.type === type)?.value ?? '00';
    return `${read('year')}-${read('month')}-${read('day')}T${read('hour')}:${read('minute')}:${read('second')}`;
  }

  async removeLayer(layer: LayerDraft): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: this.transloco.translate('panel.confirm.removeLayer'),
      message: this.transloco.translate('panel.confirm.removeLayerMessage'),
      confirmLabel: this.transloco.translate('panel.confirm.delete'),
      destructive: true,
    });
    if (!confirmed) return;
    this.livestrap.cancelPersistLayerContent(layer.clientId);
    this.livestrap.draftLayers.update((list) =>
      list.filter((row) => row.clientId !== layer.clientId),
    );
    // Absolute path — relative `..` under /cg lazy routes can miss the
    // package URL and hit app `**` → /login.
    const id = this.packageId;
    void this.router.navigate(id ? ['/panel', id] : ['/panel']);
  }
}
