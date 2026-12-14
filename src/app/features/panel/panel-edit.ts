import { Dialog } from '@angular/cdk/dialog';
import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDropList,
} from '@angular/cdk/drag-drop';
import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DoCheck,
  HostListener,
  NgZone,
  OnDestroy,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterLink,
  RouterOutlet,
} from '@angular/router';
import { filter, map, startWith } from 'rxjs/operators';
import { HasUnsavedChanges } from '../../core/guards/unsaved-changes.guard';
import {
  CUT_DURATION_MS,
  DEFAULT_DURATION_MS,
  ELEMENT_CATALOG,
  ElementType,
  MAX_DURATION_MS,
  PACKAGE_ROLE_OPTIONS,
  PackageEditMode,
  PackageLook,
  PackageRole,
  PreviewBackdrop,
  WHEEL_MIN_FADE_MS,
} from '../../core/livestrap/livestrap.constants';
import { LayerDraft, Package } from '../../core/livestrap/livestrap.model';
import { LivestrapService } from '../../core/livestrap/livestrap.service';
import {
  buildOverlayUrl,
  createEmptyLayer,
  elementLabel,
  isCut,
  isMono,
  layerDisplayName,
  layerToDraft,
  normalizeDurationMs,
  packageHasUnsavedIdentity,
  setDesktopViewport,
} from '../../core/livestrap/livestrap.util';
import { MixPreview } from '../../core/livestrap/mix-preview';
import { OutputFrame } from '../../core/livestrap/output-frame';
import { WheelSelect, WheelStep } from '../../core/livestrap/wheel.directive';
import { NotificationService } from '../../core/notification/notification.service';
import { copyTextToClipboard } from '../../core/utils/copy-text.util';
import { Button } from '../../ui/button/button';
import { ConfirmService } from '../../ui/confirm-dialog/confirm.service';
import { Icon } from '../../ui/icon/icon';
import { TextInput } from '../../ui/input/input';
import { Segmented } from '../../ui/segmented/segmented';
import { SegmentedOption } from '../../ui/ui.model';
import { OnAirDialog, OnAirDialogData } from './on-air-dialog';

/** Debounce Direct-mode auto-save so typing a name does not hammer the DB. */
const DIRECT_AUTOSAVE_MS = 450;

@Component({
  selector: 'app-panel-edit',
  imports: [
    FormsModule,
    RouterLink,
    RouterOutlet,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
    MixPreview,
    OutputFrame,
    WheelStep,
    WheelSelect,
    Button,
    Icon,
    TextInput,
    Segmented,
  ],
  templateUrl: './panel-edit.html',
  styleUrl: './panel-edit.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelEdit implements OnInit, OnDestroy, DoCheck, HasUnsavedChanges {
  /** Bound from the `:id` route param when editing an existing package. */
  readonly id = input<string>();

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private zone = inject(NgZone);
  private document = inject(DOCUMENT);
  private notification = inject(NotificationService);
  private confirm = inject(ConfirmService);
  private dialog = inject(Dialog);
  readonly livestrap = inject(LivestrapService);

  readonly catalog = ELEMENT_CATALOG;
  readonly roleOptions = PACKAGE_ROLE_OPTIONS;
  readonly backdrops = PreviewBackdrop;
  readonly cutMs = CUT_DURATION_MS;
  readonly maxDurationMs = MAX_DURATION_MS;
  readonly wheelMinMs = WHEEL_MIN_FADE_MS;
  readonly looks = PackageLook;
  readonly editModes = PackageEditMode;
  readonly returnUrl = '/panel';

  readonly editModeOptions: readonly SegmentedOption<PackageEditMode>[] = [
    { value: PackageEditMode.Studio, label: 'Studio' },
    { value: PackageEditMode.Direct, label: 'Direct' },
  ];
  readonly appearOptions: readonly SegmentedOption<'fade' | 'cut'>[] = [
    { value: 'fade', label: 'Fade' },
    { value: 'cut', label: 'Cut' },
  ];
  readonly lookOptions: readonly SegmentedOption<PackageLook>[] = [
    { value: PackageLook.Color, label: 'Color' },
    { value: PackageLook.Mono, label: 'B&W' },
  ];
  readonly backdropOptions: readonly SegmentedOption<PreviewBackdrop>[] = [
    { value: PreviewBackdrop.Checkerboard, label: 'Alpha' },
    { value: PreviewBackdrop.Dim, label: 'Dim' },
  ];

  readonly item = this.livestrap.draftItem;
  readonly layers = this.livestrap.draftLayers;
  readonly editMode = this.livestrap.editMode;
  readonly selectedLayerId = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      startWith(null),
      map(() => this.route.snapshot.firstChild?.paramMap.get('layerId') ?? ''),
    ),
    {
      initialValue: this.route.snapshot.firstChild?.paramMap.get('layerId') ?? '',
    },
  );
  /** Half window: Package settings live in a floating panel opened from the bar. */
  readonly settingsOpen = signal(false);
  /** Layers OBS really has on air (the "On air ×N" count). */
  readonly onAirLayerCount = computed(
    () => this.livestrap.onAirOutput()?.layers.length ?? 0,
  );
  isDirty = signal(false);
  isSaveDisabled = signal(true);
  readonly packageBackdrop = this.livestrap.packageBackdrop;
  /** Layer type chosen in the dashed add card. */
  readonly addType = signal<ElementType>(ElementType.Logo);
  readonly addTypeValues = this.catalog
    .filter((item) => item.shipped)
    .map((item) => item.type);
  /** Package OBS token once the package exists; the On air monitor loads `/o/` with it. */
  readonly onAirToken = computed(() => {
    const token = this.item()?.public_token;
    return token && this.packageId ? token : '';
  });
  private lastFadeMs = DEFAULT_DURATION_MS;
  private layerDragged = false;
  private autoSaveTimer = 0;
  private pendingAutoSaveSnapshot = '';
  private autoSaveInFlight = false;

  syncStatus = computed<'loading' | 'up-to-date' | 'unsaved' | 'none'>(() => {
    if (this.livestrap.loading()) return 'loading';
    if (this.isDirty()) return 'unsaved';
    if (this.packageId) return 'up-to-date';
    return 'none';
  });

  get packageId(): string | null {
    const key = this.livestrap.draftKey();
    return typeof key === 'string' ? key : null;
  }

  isDirectMode(): boolean {
    return this.livestrap.isDirectEditMode();
  }

  nameTaken(): boolean {
    const item = this.item();
    if (!item) return false;
    return this.livestrap.isPackageNameTaken(item.name ?? '', item.id);
  }

  isStudioMode(): boolean {
    return this.editMode() === PackageEditMode.Studio;
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent) {
    if (this.isDirty()) {
      event.preventDefault();
      return false;
    }
    return true;
  }

  ngDoCheck(): void {
    const original = this.livestrap.draftOriginal();
    if (!original || !this.item()) return;
    // Mix only — Layer content never dirties Package / Take.
    const snapshot = JSON.stringify(this.livestrap.mixSnapshot());
    const currentlyDirty = snapshot !== original;
    if (this.isDirty() !== currentlyDirty) {
      this.isDirty.set(currentlyDirty);
    }
    const invalid = packageHasUnsavedIdentity(this.item() as Pick<Package, 'name'>);
    const disabled = !currentlyDirty || invalid || this.livestrap.loading();
    if (this.isSaveDisabled() !== disabled) {
      this.isSaveDisabled.set(disabled);
    }
    this.scheduleDirectAutoSave(currentlyDirty, invalid, snapshot);
  }

  async ngOnInit(): Promise<void> {
    setDesktopViewport(this.document, true);
    void this.livestrap.fetchAllPackages();
    const id = this.id() ?? this.route.snapshot.paramMap.get('id');
    if (id) {
      const ok = await this.livestrap.loadSavedDraft(id);
      this.zone.run(() => {
        if (!ok) {
          this.router.navigateByUrl(this.returnUrl);
          return;
        }
        // A check may have run against the previous draft while this load
        // was in flight. The loaded row is the saved mix.
        this.isDirty.set(false);
        this.dropMissingLayerRoute();
      });
      return;
    }

    this.livestrap.beginNewDraft();
    this.dropMissingLayerRoute();
  }

  ngOnDestroy(): void {
    this.cancelDirectAutoSave();
    setDesktopViewport(this.document, false);
    // Panel closed: leave its Realtime send channels (re-joined lazily).
    void this.livestrap.releaseOverlaySendChannels();
  }

  elementLabel = elementLabel;
  layerDisplayName = layerDisplayName;

  setEditMode(mode: PackageEditMode): void {
    if (this.editMode() === mode) return;
    this.livestrap.setEditMode(mode, this.packageId);
    if (
      mode === PackageEditMode.Direct &&
      this.packageId &&
      this.isDirty() &&
      !packageHasUnsavedIdentity(this.item() as Pick<Package, 'name'>)
    ) {
      void this.onSave();
    }
  }

  setAddType(value: string): void {
    const match = this.catalog.find((item) => item.type === value);
    if (match) this.addType.set(match.type);
  }

  addElement(type: ElementType): void {
    const def = this.catalog.find((item) => item.type === type);
    if (!def?.shipped) {
      this.notification.handleError(
        'Element',
        `${def?.label ?? type} is next — Logo and Subtitle are on this Panel.`,
      );
      return;
    }
    const layer = createEmptyLayer(type, this.layers().length);
    if (!layer) return;
    this.livestrap.draftLayers.update((list) => [...list, layer]);
    this.openLayer(layer);
  }

  openLayer(layer: LayerDraft): void {
    if (this.layerDragged) {
      this.layerDragged = false;
      return;
    }
    if (this.selectedLayerId() === layer.clientId) {
      void this.router.navigate(this.panelCommands());
      return;
    }
    void this.router.navigate(this.layerCommands(layer.clientId));
  }

  toggleSettings(): void {
    this.settingsOpen.update((value) => !value);
  }

  @HostListener('document:keydown.escape')
  closeSettings(): void {
    if (this.settingsOpen()) this.settingsOpen.set(false);
  }

  /** Direct auto-saves an existing package, so Take stays visible but off. */
  isTakeDisabled(): boolean {
    if (this.isDirectMode() && this.packageId) return true;
    return this.isSaveDisabled();
  }

  toggleVisible(layer: LayerDraft, event: Event): void {
    event.stopPropagation();
    void this.livestrap.setLayerVisible(layer.clientId, !layer.visible);
  }

  onLayerDragStarted(): void {
    this.layerDragged = true;
  }

  onLayerDrop(event: CdkDragDrop<LayerDraft[]>): void {
    this.livestrap.reorderLayers(event.previousIndex, event.currentIndex);
  }

  setRole(role: PackageRole): void {
    const pkg = this.item();
    if (!pkg) return;
    pkg.role = role;
  }

  onAppear(value: 'fade' | 'cut'): void {
    if (value === 'cut') this.setCut();
    else this.setFade();
  }

  onLook(value: PackageLook): void {
    if (value === PackageLook.Color || value === PackageLook.Mono) {
      this.setLook(value);
    }
  }

  isCut(): boolean {
    return isCut(this.item()?.duration_ms);
  }

  packageDurationMs(): number {
    return normalizeDurationMs(this.item()?.duration_ms);
  }

  pendingLook(): PackageLook {
    return this.item()?.look ?? PackageLook.Color;
  }

  setCut(): void {
    const current = this.packageDurationMs();
    if (current > this.cutMs) {
      this.lastFadeMs = current;
    }
    this.setDurationMs(this.cutMs);
  }

  setFade(): void {
    if (!this.isCut()) return;
    this.setDurationMs(this.lastFadeMs);
  }

  onDurationMsChange(value: number | string): void {
    this.setDurationMs(value);
  }

  private setDurationMs(value: unknown): void {
    const pkg = this.item();
    if (!pkg) return;
    pkg.duration_ms = normalizeDurationMs(value);
  }

  isMono(): boolean {
    return isMono(this.item()?.look);
  }

  setLook(look: PackageLook): void {
    const pkg = this.item();
    if (!pkg) return;
    pkg.look = look;
  }

  packageOutputUrl(): string {
    const token = this.item()?.public_token;
    if (!token || !this.packageId) return '';
    return buildOverlayUrl(token, window.location);
  }

  openOnAirDialog(): void {
    const token = this.onAirToken();
    if (!token) return;
    this.dialog.open<void, OnAirDialogData, OnAirDialog>(OnAirDialog, {
      data: { token, packageName: this.item()?.name ?? '' },
      width: 'min(1600px, 92vw, calc((92vh - 76px) * 16 / 9))',
      maxWidth: '92vw',
      autoFocus: 'dialog',
      backdropClass: 'aero-backdrop',
      panelClass: 'aero-dialog-panel',
    });
  }

  async copyPackageOutput(): Promise<void> {
    const url = this.packageOutputUrl();
    if (!url) {
      this.notification.handleError(
        'Package output',
        'Create the package first to get the OBS URL.',
      );
      return;
    }
    try {
      await copyTextToClipboard(url);
      this.notification.showSuccess('OBS URL copied');
    } catch (error: unknown) {
      this.notification.handleError('Copy failed', error);
    }
  }

  async onSave(options?: { quiet?: boolean }): Promise<void> {
    const data = this.item();
    if (!data || packageHasUnsavedIdentity(data as Pick<Package, 'name'>)) {
      return;
    }
    this.cancelDirectAutoSave();
    const previousClientId = this.selectedLayerId();
    const previousToken = this.layers().find(
      (row) => row.clientId === previousClientId,
    )?.public_token;
    const hadPackageId = !!this.id() || !!this.route.snapshot.paramMap.get('id');
    const previousEditMode = this.editMode();
    const savedResult = await this.livestrap.savePackage(data, this.layers(), options);
    if (!savedResult) return;
    const id = savedResult.packageId;
    // Persist Direct/Studio against the real package id after first Create.
    this.livestrap.setEditMode(previousEditMode, id);
    // The save already returned every row (ids for new Layers), so there is
    // no second full download of the package and its subtitle lines.
    let nextLayerId = previousClientId;
    this.zone.run(() => {
      const drafts = savedResult.layers.map((layer) => layerToDraft(layer));
      this.livestrap.mergeSavedDraft(savedResult.package, drafts);
      const still =
        drafts.find((row) => row.clientId === previousClientId) ??
        drafts.find((row) => row.id === previousClientId) ??
        drafts.find((row) => !!previousToken && row.public_token === previousToken);
      nextLayerId = still?.clientId ?? '';
    });
    if (!hadPackageId) {
      if (nextLayerId) {
        await this.router.navigate(['/panel', id, 'layer', nextLayerId], {
          replaceUrl: true,
        });
      } else {
        await this.router.navigate(['/panel', id], { replaceUrl: true });
      }
      return;
    }
    if (previousClientId && nextLayerId && nextLayerId !== previousClientId) {
      await this.router.navigate(this.layerCommands(nextLayerId), {
        replaceUrl: true,
      });
    }
  }

  async onDelete(): Promise<void> {
    const id = this.packageId;
    if (!id) return;
    const confirmed = await this.confirm.confirm({
      title: 'Delete package',
      message: 'Delete this package and its layers?',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!confirmed) return;
    const ok = await this.livestrap.deletePackage(id);
    if (ok) {
      this.isDirty.set(false);
      this.livestrap.clearDraft();
      this.router.navigateByUrl(this.returnUrl);
    }
  }

  private scheduleDirectAutoSave(
    dirty: boolean,
    invalid: boolean,
    snapshot: string,
  ): void {
    const canSave =
      this.isDirectMode() &&
      !!this.packageId &&
      dirty &&
      !invalid &&
      !this.livestrap.loading() &&
      !this.autoSaveInFlight;
    if (!canSave) {
      this.cancelDirectAutoSave();
      return;
    }
    // Ticker / Clock frames re-enter ngDoCheck constantly. Keep the pending
    // timer unless the mix itself changed (typing still collapses to one save).
    if (this.autoSaveTimer !== 0 && this.pendingAutoSaveSnapshot === snapshot) {
      return;
    }
    window.clearTimeout(this.autoSaveTimer);
    this.pendingAutoSaveSnapshot = snapshot;
    this.autoSaveTimer = window.setTimeout(() => {
      this.autoSaveTimer = 0;
      this.pendingAutoSaveSnapshot = '';
      void this.runDirectAutoSave();
    }, DIRECT_AUTOSAVE_MS);
  }

  private cancelDirectAutoSave(): void {
    window.clearTimeout(this.autoSaveTimer);
    this.autoSaveTimer = 0;
    this.pendingAutoSaveSnapshot = '';
  }

  private async runDirectAutoSave(): Promise<void> {
    if (
      !this.isDirectMode() ||
      !this.packageId ||
      !this.isDirty() ||
      this.livestrap.loading() ||
      this.autoSaveInFlight
    ) {
      return;
    }
    const data = this.item();
    if (!data || packageHasUnsavedIdentity(data as Pick<Package, 'name'>)) {
      return;
    }
    this.autoSaveInFlight = true;
    try {
      await this.onSave({ quiet: true });
    } finally {
      this.autoSaveInFlight = false;
    }
  }

  private panelCommands(): (string | number)[] {
    const id = this.packageId ?? this.id() ?? this.route.snapshot.paramMap.get('id');
    return id ? ['/panel', id] : ['/panel', 'new'];
  }

  private layerCommands(layerId: string): (string | number)[] {
    return [...this.panelCommands(), 'layer', layerId];
  }

  private dropMissingLayerRoute(): void {
    const layerId = this.route.snapshot.firstChild?.paramMap.get('layerId');
    if (!layerId) return;
    if (this.layers().some((row) => row.clientId === layerId)) return;
    void this.router.navigate(this.panelCommands(), { replaceUrl: true });
  }
}
