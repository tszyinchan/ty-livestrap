import { Injectable, NgZone, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { RealtimeChannel } from '@supabase/supabase-js';
import { elementLabelKey } from '../i18n/panel-labels';
import { AuthService } from '../auth/auth.service';
import { RecordStatus } from '../models/status.enum';
import { NotificationService } from '../notification/notification.service';
import { SupabaseService } from '../supabase/supabase.service';
import {
  DEFAULT_DURATION_MS,
  LOGO_BUCKET,
  OVERLAY_BROADCAST_EVENT,
  OVERLAY_CUE_KIND,
  OVERLAY_TITLE_KIND,
  OVERLAY_PRESENCE_ROLE,
  PRESENCE_SYNC_WAIT_MS,
  PackageEditMode,
  PackageLook,
  PackageRole,
  PreviewBackdrop,
} from './livestrap.constants';
import {
  Layer,
  LayerDraft,
  LayerPayload,
  OutputState,
  OverlayCueMessage,
  OverlayTitleMessage,
  Package,
  TitleLive,
  PublicOutput,
} from './livestrap.model';
import { buildDemoLayers } from './demo-package.util';
import {
  outputChannelName,
  createPublicToken,
  createEmptyLogoLayer,
  isOverlayCueMessage,
  isOverlayTitleMessage,
  copiedLayerPayload,
  duplicateLayerDraft,
  layerContentSignature,
  layerToDraft,
  normalizeDurationMs,
  normalizeLayer,
  normalizeLayerLook,
  normalizeLayerPayload,
  normalizeLook,
  normalizeOutputState,
  normalizePackage,
  normalizePublicOutput,
  readPackageEditMode,
  writePackageEditMode,
} from './livestrap.util';

/** Debounce Layer content writes (always Direct — not Package Take). */
const LAYER_CONTENT_AUTOSAVE_MS = 450;

/**
 * Columns the list needs from `livestrap_layer` — `normalizeLayer` requires
 * id / package_id / public_token / element_type; `payload` is left out.
 */
const LAYER_LIST_COLUMNS =
  'id, package_id, element_type, public_token, name, visible, sort_order, status';

@Injectable({ providedIn: 'root' })
export class LivestrapService {
  private supabase = inject(SupabaseService).client;
  private auth = inject(AuthService);
  private notification = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);
  private zone = inject(NgZone);
  private overlayListenChannel: RealtimeChannel | null = null;
  private overlaySendChannels = new Map<string, RealtimeChannel>();
  private overlaySendJoins = new Map<string, Promise<RealtimeChannel | null>>();
  /** Per send channel: resolves `true` on the first Presence sync. */
  private overlayPresenceSynced = new Map<string, Promise<boolean>>();
  /**
   * Last OBS-visible content (layout / look / payload without the cue) that
   * was published per Layer. Lets a Name-only edit skip the publish. Missing
   * entry = unknown, which always publishes (fail-open).
   */
  private lastPublishedSig = new Map<string, string>();
  private layerContentPersistTimers = new Map<string, number>();
  private transitionPersistTimers = new Map<string, number>();
  private layerContentPersistInFlight = new Set<string>();
  private cueSeqByClient = new Map<string, number>();
  private cueWriteQueue = new Map<
    string,
    { index: number | null; cursor: number }
  >();
  private cueFlushPromises = new Map<string, Promise<void>>();
  private titleSeqByClient = new Map<string, number>();
  private titleWriteQueue = new Map<
    string,
    { onAir: string[]; live: TitleLive }
  >();
  private titleFlushPromises = new Map<string, Promise<void>>();
  /** Title messages sent while a full publish was already fetching. */
  private latestTitleByLayer = new Map<
    string,
    { message: OverlayTitleMessage; at: number }
  >();

  packages = signal<Package[]>([]);
  layers = signal<Layer[]>([]);
  loading = signal(false);

  /** `undefined` = no session; `null` = new package; string = saved id. */
  draftKey = signal<string | null | undefined>(undefined);
  draftItem = signal<Partial<Package> | null>(null);
  draftLayers = signal<LayerDraft[]>([]);
  /**
   * Clean baseline for Package Unsaved / Take — mix only (package fields +
   * layer membership / visible / order). Layer content is never in here;
   * it is always Direct and does not dirty the Package.
   */
  draftOriginal = signal('');
  /**
   * What OBS has: the exact RPC output last sent to the overlay (only set
   * after Realtime `send` succeeded). `null` until the package exists.
   */
  onAirOutput = signal<PublicOutput | null>(null);
  /** Latest live cue that reached OBS (package token). */
  onAirCue = signal<OverlayCueMessage | null>(null);
  /** Latest Title On/Off or Live Push that reached OBS (package token). */
  onAirTitle = signal<OverlayTitleMessage | null>(null);
  /** Direct = live to air; Studio = Pending then Save. Per package in localStorage. */
  editMode = signal(PackageEditMode.Studio);
  /** Panel Stage checkerboard / dim — bar monitors, layer tiles, desk, enlarge. */
  packageBackdrop = signal(PreviewBackdrop.Dim);

  loadEditModeForPackage(packageId: string | null): void {
    this.editMode.set(readPackageEditMode(packageId));
  }

  setEditMode(mode: PackageEditMode, packageId: string | null): void {
    this.editMode.set(mode);
    writePackageEditMode(packageId, mode);
  }

  isDirectEditMode(): boolean {
    return this.editMode() === PackageEditMode.Direct;
  }

  async fetchAllPackages(force = false): Promise<boolean> {
    const userId = this.auth.userId();
    if (!userId) {
      this.zone.run(() => {
        this.packages.set([]);
        this.layers.set([]);
        this.loading.set(false);
      });
      return false;
    }
    if (this.packages().length > 0 && !force) return true;

    this.loading.set(true);
    try {
      const [packageResult, layerResult] = await Promise.all([
        this.supabase
          .from('livestrap_package')
          .select('*')
          .eq('owner_id', userId)
          .is('deleted_at', null)
          .order('name', { ascending: true }),
        // List summary only (never `payload`, which holds the subtitle
        // lines). A Panel loads full rows via fetchPackageById.
        this.supabase
          .from('livestrap_layer')
          .select(LAYER_LIST_COLUMNS)
          .is('deleted_at', null)
          .order('sort_order', { ascending: true }),
      ]);

      if (packageResult.error) throw packageResult.error;
      if (layerResult.error) throw layerResult.error;

      const packages = (packageResult.data ?? [])
        .map((row) => normalizePackage(row))
        .filter((pkg): pkg is Package => pkg !== null);
      const packageIds = new Set(
        packages.map((pkg) => pkg.id),
      );

      this.zone.run(() => {
        this.packages.set(packages);
        this.layers.set(
          (layerResult.data ?? [])
            .map((row) => normalizeLayer(row))
            .filter(
              (layer): layer is Layer =>
                layer !== null && packageIds.has(layer.package_id),
            ),
        );
        this.loading.set(false);
      });
      return true;
    } catch (error: unknown) {
      this.notification.handleError(this.transloco.translate('panel.errors.fetchPackages'), error);
      this.zone.run(() => this.loading.set(false));
      return false;
    }
  }

  async fetchPackageById(
    id: string,
  ): Promise<{ package: Package; layers: Layer[] } | null> {
    const userId = this.auth.userId();
    if (!userId) {
      this.zone.run(() => this.loading.set(false));
      return null;
    }

    this.loading.set(true);
    try {
      const [packageResult, layerResult] = await Promise.all([
        this.supabase
          .from('livestrap_package')
          .select('*')
          .eq('id', id)
          .eq('owner_id', userId)
          .is('deleted_at', null)
          .single(),
        this.supabase
          .from('livestrap_layer')
          .select('*')
          .eq('package_id', id)
          .is('deleted_at', null)
          .order('sort_order', { ascending: true }),
      ]);

      if (packageResult.error) throw packageResult.error;
      if (layerResult.error) throw layerResult.error;

      const layers = (layerResult.data ?? [])
        .map((row) => normalizeLayer(row))
        .filter(
          (layer): layer is Layer => layer !== null && layer.package_id === id,
        );

      const pkg = normalizePackage(packageResult.data);
      if (!pkg) throw new Error('package row was incomplete');

      return this.zone.run(() => {
        this.loading.set(false);
        return {
          package: pkg,
          layers,
        };
      });
    } catch (error: unknown) {
      this.notification.handleError(this.transloco.translate('panel.errors.fetchPackage'), error);
      return this.zone.run(() => {
        this.loading.set(false);
        return null;
      });
    }
  }

  /**
   * Another of this user's packages already uses the name.
   * Comparison ignores case and surrounding spaces. Soft-deleted rows are
   * not in the loaded list, so they do not count.
   */
  isPackageNameTaken(name: string, exceptId?: string): boolean {
    const nameKey = name.trim().toLowerCase();
    if (!nameKey) return false;
    return this.packages().some(
      (row) => row.id !== exceptId && row.name.trim().toLowerCase() === nameKey,
    );
  }

  async savePackage(
    pkg: Partial<Package>,
    drafts: LayerDraft[],
    options?: { quiet?: boolean },
  ): Promise<{ packageId: string; package: Package; layers: Layer[] } | null> {
    // Layer content is always Direct — flush pending desk writes before
    // mix Take/Create so a reload cannot clobber unsaved content.
    await this.flushPendingLayerContent();
    // Last clean mix (load / previous save): lets us write and publish only
    // what really changed.
    const baseline = this.mixBaseline();

    const isNew = !pkg.id;
    const {
      seq_no,
      created_at,
      updated_at,
      deleted_at,
      ...packagePayload
    } = pkg;
    const publicToken =
      packagePayload.public_token?.trim() || createPublicToken();

    const userId = this.auth.userId();
    if (!userId) {
      this.notification.handleError(this.transloco.translate('panel.errors.notSignedIn'));
      return null;
    }

    if (this.isPackageNameTaken(packagePayload.name ?? '', pkg.id)) {
      return null;
    }

    this.loading.set(true);
    try {
      const packageQuery = isNew
        ? this.supabase
            .from('livestrap_package')
            .insert({
              name: packagePayload.name?.trim(),
              role: packagePayload.role,
              public_token: publicToken,
              owner_id: userId,
              duration_ms: normalizeDurationMs(packagePayload.duration_ms),
              look: normalizeLook(packagePayload.look),
              status: packagePayload.status,
            })
            .select()
            .single()
        : this.supabase
            .from('livestrap_package')
            .update({
              name: packagePayload.name?.trim(),
              role: packagePayload.role,
              duration_ms: normalizeDurationMs(packagePayload.duration_ms),
              look: normalizeLook(packagePayload.look),
              status: packagePayload.status,
              updated_at: new Date().toISOString(),
            })
            .eq('id', pkg.id)
            .eq('owner_id', userId)
            .select()
            .single();

      const { data: savedPackage, error: packageError } = await packageQuery;
      if (packageError) throw packageError;

      const saved = normalizePackage(savedPackage);
      if (!saved) throw new Error('Saved package row was incomplete');
      const packageId = saved.id;
      const existing = isNew
        ? []
        : this.layers().filter((layer) => layer.package_id === packageId);
      const keptIds = new Set(
        drafts
          .map((draft) => draft.id)
          .filter((id): id is string => !!id),
      );

      const staleLayers = existing.filter(
        (layer) => !keptIds.has(layer.id),
      );
      for (const stale of staleLayers) {
        const { error } = await this.supabase.rpc(
          'livestrap_layer_soft_delete_single_record',
          { record_id: stale.id },
        );
        if (error) throw error;
      }

      const baselineById = new Map(
        (baseline?.layers ?? [])
          .filter((row) => !!row.id)
          .map((row) => [row.id as string, row]),
      );
      // What changed decides what gets written and published. No baseline
      // (or a brand-new package) means everything is treated as changed.
      let mixChanged = isNew || !baseline || staleLayers.length > 0;
      const changedLayerTokens: string[] = [];
      const savedLayers: Layer[] = [];
      for (const [index, draft] of drafts.entries()) {
        // Take / Package autosave owns mix only for existing rows. New rows
        // still need a full insert (first Create). Content edits after that
        // go through persistLayerContent / cue patches — never Take.
        if (draft.id) {
          const before = baselineById.get(draft.id);
          const unchanged =
            !!before &&
            before.visible === draft.visible &&
            before.sort_order === index;
          if (!unchanged) {
            // No `.select()`: the row (with its subtitle lines) stays in the DB.
            const { error } = await this.supabase
              .from('livestrap_layer')
              .update({
                visible: draft.visible,
                sort_order: index,
                status: draft.status,
                updated_at: new Date().toISOString(),
              })
              .eq('id', draft.id);
            if (error) throw error;
            mixChanged = true;
            if (!before || before.visible !== draft.visible) {
              changedLayerTokens.push(draft.public_token);
            }
          }
          savedLayers.push(
            this.layerFromDraft(
              draft,
              packageId,
              index,
              draft.id,
            ),
          );
          continue;
        }

        const { data, error } = await this.supabase
          .from('livestrap_layer')
          .insert({
            package_id: packageId,
            element_type: draft.element_type,
            public_token: draft.public_token,
            name: draft.name?.trim() ?? '',
            layout: draft.layout,
            payload: draft.payload,
            visible: draft.visible,
            look: normalizeLayerLook(draft.look),
            sort_order: index,
            status: draft.status,
          })
          .select('id, seq_no, created_at, updated_at')
          .single();
        if (error) throw error;
        const row = data as unknown as Record<string, unknown>;
        const newId = row['id'];
        if (typeof newId !== 'string' || !newId) {
          throw new Error('Inserted layer row was incomplete');
        }
        mixChanged = true;
        changedLayerTokens.push(draft.public_token);
        savedLayers.push(this.layerFromDraft(draft, packageId, index, newId, row));
      }

      // Layer outputs embed the Package duration / look, so those reach every
      // Layer token; Name / Role are not rendered by OBS at all.
      const packageOutputChanged =
        isNew ||
        !baseline?.package ||
        baseline.package.duration_ms !== saved.duration_ms ||
        baseline.package.look !== saved.look ||
        baseline.package.status !== saved.status;
      const publishPackage = mixChanged || packageOutputChanged;
      const publishLayerTokens = [
        ...staleLayers.map((layer) => layer.public_token),
        ...(packageOutputChanged
          ? savedLayers.map((layer) => layer.public_token)
          : changedLayerTokens),
      ];

      return this.zone.run(() => {
        this.packages.update((list) =>
          isNew
            ? [...list, saved].sort((a, b) => a.name.localeCompare(b.name))
            : list.map((item) =>
                item.id === saved.id ? saved : item,
              ),
        );
        this.layers.update((list) => [
          ...list.filter((layer) => layer.package_id !== packageId),
          ...savedLayers,
        ]);
        this.loading.set(false);
        if (!options?.quiet) {
          this.notification.showSuccess(
            this.transloco.translate(isNew ? 'panel.toast.packageCreated' : 'panel.toast.onAir'),
          );
        }
        if (publishPackage) {
          void this.publishOverlayOutputs(
            saved.public_token,
            publishLayerTokens,
          );
        }
        return { packageId, package: saved, layers: savedLayers };
      });
    } catch (error: unknown) {
      this.notification.handleError(this.transloco.translate('panel.errors.savePackage'), error);
      return this.zone.run(() => {
        this.loading.set(false);
        return null;
      });
    }
  }

  async deletePackage(id: string): Promise<boolean> {
    this.loading.set(true);
    try {
      const { error } = await this.supabase.rpc(
        'livestrap_package_soft_delete_single_record',
        { record_id: id },
      );
      if (error) throw error;

      const removed = this.packages().find((item) => item.id === id);
      const removedLayerTokens = this.layers()
        .filter((layer) => layer.package_id === id)
        .map((layer) => layer.public_token);

      return this.zone.run(() => {
        this.packages.update((list) =>
          list.filter((item) => item.id !== id),
        );
        this.layers.update((list) =>
          list.filter((layer) => layer.package_id !== id),
        );
        this.loading.set(false);
        this.notification.showSuccess(this.transloco.translate('panel.toast.packageDeleted'));
        if (removed) {
          void this.publishOverlayOutputs(
            removed.public_token,
            removedLayerTokens,
          );
        }
        return true;
      });
    } catch (error: unknown) {
      this.notification.handleError(this.transloco.translate('panel.errors.deletePackage'), error);
      return this.zone.run(() => {
        this.loading.set(false);
        return false;
      });
    }
  }

  /**
   * First-run demo: Title, Subtitle, and Logo with sample copy in the active
   * language. Does not change `beginNewDraft()` for ordinary new packages.
   */
  async createDemoPackage(): Promise<string | null> {
    const layers = buildDemoLayers({
      titleName: this.transloco.translate('landing.demoPackage.titleName'),
      titleRole: this.transloco.translate('landing.demoPackage.titleRole'),
      subtitleLines: [
        this.transloco.translate('landing.demoPackage.subtitle1'),
        this.transloco.translate('landing.demoPackage.subtitle2'),
        this.transloco.translate('landing.demoPackage.subtitle3'),
      ],
    });
    if (!layers) {
      this.notification.handleError(this.transloco.translate('panel.errors.savePackage'));
      return null;
    }
    this.clearDraft();
    const saved = await this.savePackage(
      {
        name: this.transloco.translate('landing.demoPackage.name'),
        role: PackageRole.Channel,
        public_token: createPublicToken(),
        duration_ms: DEFAULT_DURATION_MS,
        look: PackageLook.Color,
        status: RecordStatus.Active,
      },
      layers,
    );
    return saved?.packageId ?? null;
  }

  beginNewDraft(): void {
    if (this.draftKey() === null && this.draftItem()) return;
    const logo = createEmptyLogoLayer(0);
    const created: Partial<Package> = {
      name: '',
      role: PackageRole.Channel,
      public_token: createPublicToken(),
      duration_ms: DEFAULT_DURATION_MS,
      look: PackageLook.Color,
      status: RecordStatus.Active,
    };
    this.lastPublishedSig.clear();
    this.draftKey.set(null);
    this.draftItem.set(created);
    this.draftLayers.set([logo]);
    this.clearOnAir();
    this.markDraftClean();
    this.loadEditModeForPackage(null);
  }

  async loadSavedDraft(id: string): Promise<boolean> {
    if (this.draftKey() === id && this.draftItem()) return true;
    const fresh = await this.fetchPackageById(id);
    if (!fresh) return false;
    this.clearOnAir();
    this.applyDraft(fresh.package, fresh.layers.map((layer) => layerToDraft(layer)));
    this.loadEditModeForPackage(id);
    void this.ensureOverlaySendChannel(fresh.package.public_token);
    const output = await this.fetchPublicOutput(fresh.package.public_token);
    this.zone.run(() => {
      // Ignore a late reply if the operator already moved to another package.
      if (this.draftKey() === id) this.onAirOutput.set(output);
    });
    return true;
  }

  applyDraft(pkg: Package, drafts: LayerDraft[]): void {
    this.draftKey.set(pkg.id);
    this.draftItem.set(structuredClone(pkg));
    this.draftLayers.set(structuredClone(drafts));
    // Freshly loaded content is what OBS already has.
    this.lastPublishedSig.clear();
    this.seedPublishedSigs(drafts);
    this.markDraftClean();
  }

  /** Remember current content as published (only rows not tracked yet). */
  private seedPublishedSigs(drafts: LayerDraft[]): void {
    for (const draft of drafts) {
      if (!draft.id || this.lastPublishedSig.has(draft.clientId)) {
        continue;
      }
      this.lastPublishedSig.set(draft.clientId, layerContentSignature(draft));
    }
  }

  /**
   * After Take / Direct autosave: keep existing layer objects (content is
   * always Live and was flushed before save) so an edit made after the flush
   * is not overwritten. Only mix fields come from the saved rows; rows that
   * were just inserted are taken as saved.
   */
  mergeSavedDraft(pkg: Package, saved: LayerDraft[]): void {
    const keep = new Map(
      this.draftLayers()
        .filter((layer) => !!layer.id)
        .map((layer) => [layer.id as string, layer]),
    );
    this.draftKey.set(pkg.id);
    this.draftItem.set(structuredClone(pkg));
    this.draftLayers.set(
      saved.map((fresh) => {
        const current = fresh.id
          ? keep.get(fresh.id)
          : undefined;
        return current
          ? {
              ...current,
              visible: fresh.visible,
              sort_order: fresh.sort_order,
              status: fresh.status,
            }
          : structuredClone(fresh);
      }),
    );
    // Only rows that were just inserted: existing rows keep their own entry
    // (a missing one stays "unknown" and publishes on the next edit).
    this.seedPublishedSigs(
      saved.filter(
        (row) => !row.id || !keep.has(row.id),
      ),
    );
    this.markDraftClean();
  }

  clearDraft(): void {
    this.lastPublishedSig.clear();
    this.draftKey.set(undefined);
    this.draftItem.set(null);
    this.draftLayers.set([]);
    this.draftOriginal.set('');
    this.clearOnAir();
  }

  /**
   * Package Unsaved / Take baseline — mix only. Layer name / layout /
   * look / payload are never compared here (always Direct).
   */
  mixSnapshot(): {
    package: {
      name: string;
      role: Package['role'];
      duration_ms: number;
      look: Package['look'];
      status: Package['status'];
    } | null;
    layers: {
      clientId: string;
      id: string | null;
      element_type: LayerDraft['element_type'];
      visible: boolean;
      sort_order: number;
    }[];
  } {
    const pkg = this.draftItem();
    return {
      package: pkg
        ? {
            name: pkg.name?.trim() ?? '',
            role: pkg.role ?? PackageRole.Channel,
            duration_ms: normalizeDurationMs(pkg.duration_ms),
            look: normalizeLook(pkg.look),
            status: pkg.status ?? RecordStatus.Active,
          }
        : null,
      layers: this.draftLayers().map((layer, index) => ({
        clientId: layer.clientId,
        id: layer.id ?? null,
        element_type: layer.element_type,
        visible: layer.visible,
        sort_order: index,
      })),
    };
  }

  /** @deprecated Prefer mixSnapshot — kept name for call sites that mean mix. */
  draftSnapshot(): ReturnType<LivestrapService['mixSnapshot']> {
    return this.mixSnapshot();
  }

  markDraftClean(): void {
    this.draftOriginal.set(JSON.stringify(this.mixSnapshot()));
  }

  /** Mix as of the last clean point (load / save), or `null` if unknown. */
  private mixBaseline(): ReturnType<LivestrapService['mixSnapshot']> | null {
    const raw = this.draftOriginal();
    if (!raw) return null;
    try {
      return JSON.parse(raw) as ReturnType<LivestrapService['mixSnapshot']>;
    } catch {
      return null;
    }
  }

  /** A saved Layer row built from the draft that was just written. */
  private layerFromDraft(
    draft: LayerDraft,
    packageId: string,
    sortOrder: number,
    id: string,
    row?: Record<string, unknown>,
  ): Layer {
    const seq = row?.['seq_no'];
    const created = row?.['created_at'];
    const updated = row?.['updated_at'];
    return {
      id: id,
      seq_no: typeof seq === 'number' ? seq : undefined,
      package_id: packageId,
      element_type: draft.element_type,
      public_token: draft.public_token,
      name: draft.name?.trim() ?? '',
      layout: structuredClone(draft.layout),
      payload: normalizeLayerPayload(draft.element_type, draft.payload),
      visible: draft.visible,
      look: normalizeLayerLook(draft.look),
      sort_order: sortOrder,
      status: draft.status,
      created_at: typeof created === 'string' ? created : undefined,
      updated_at: typeof updated === 'string' ? updated : undefined,
      deleted_at: null,
    };
  }

  private clearOnAir(): void {
    this.onAirOutput.set(null);
    this.onAirCue.set(null);
    this.onAirTitle.set(null);
  }

  touchPreview(): void {
    this.draftLayers.update((list) =>
      list.map((layer) => ({
        ...layer,
        layout: { ...layer.layout },
        payload: {
          ...layer.payload,
          lines: [...layer.payload.lines],
          ...(layer.payload.items
            ? { items: layer.payload.items.map((item) => ({ ...item })) }
            : {}),
        },
      })),
    );
  }

  /**
   * Layer content is always Direct — layout / Look / payload / name go to
   * DB + On air whether Package Studio is waiting for Take or not. Mix
   * (visible / z-order / package fields) still waits for Take in Studio.
   * No-op until the layer row exists in DB.
   */
  schedulePersistLayerContent(clientId: string): void {
    // Layer content is always Live: DB write is debounced, then the output
    // is published (Panel On air follows that publish, not the draft).
    const previous = this.layerContentPersistTimers.get(clientId);
    if (previous !== undefined) window.clearTimeout(previous);
    const handle = window.setTimeout(() => {
      this.layerContentPersistTimers.delete(clientId);
      void this.persistLayerContent(clientId);
    }, LAYER_CONTENT_AUTOSAVE_MS);
    this.layerContentPersistTimers.set(clientId, handle);
  }

  /** Drop a pending Live write (layer removed from the draft). */
  cancelPersistLayerContent(clientId: string): void {
    const transition = this.transitionPersistTimers.get(clientId);
    if (transition !== undefined) {
      window.clearTimeout(transition);
      this.transitionPersistTimers.delete(clientId);
    }
    const previous = this.layerContentPersistTimers.get(clientId);
    if (previous === undefined) return;
    window.clearTimeout(previous);
    this.layerContentPersistTimers.delete(clientId);
  }

  /** Run any debounced desk content writes now (before mix Take/Create). */
  async flushPendingLayerContent(): Promise<void> {
    const pending = [...this.layerContentPersistTimers.keys()];
    for (const clientId of pending) {
      const handle = this.layerContentPersistTimers.get(clientId);
      if (handle !== undefined) window.clearTimeout(handle);
      this.layerContentPersistTimers.delete(clientId);
    }
    const pendingTransitions = [...this.transitionPersistTimers.keys()];
    for (const clientId of pendingTransitions) {
      const handle = this.transitionPersistTimers.get(clientId);
      if (handle !== undefined) window.clearTimeout(handle);
      this.transitionPersistTimers.delete(clientId);
    }
    await Promise.all([
      ...pending.map((id) => this.persistLayerContent(id)),
      ...pendingTransitions.map((id) => this.persistLayerTransition(id)),
    ]);
    for (let i = 0; i < 40 && this.layerContentPersistInFlight.size > 0; i++) {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 50));
    }
    await this.waitForPendingCueWrites();
    await this.waitForPendingTitleWrites();
  }

  async persistLayerContent(clientId: string): Promise<boolean> {
    await this.waitForPendingCueWrites();
    await this.waitForPendingTitleWrites();
    const current = this.draftLayers().find((layer) => layer.clientId === clientId);
    if (!current?.id) return false;
    if (this.layerContentPersistInFlight.has(clientId)) {
      this.schedulePersistLayerContent(clientId);
      return false;
    }

    const layout = structuredClone(current.layout);
    const look = normalizeLayerLook(current.look);
    const name = current.name?.trim() ?? '';
    const payload = normalizeLayerPayload(current.element_type, current.payload);

    this.layerContentPersistInFlight.add(clientId);
    try {
      const { error } = await this.supabase
        .from('livestrap_layer')
        .update({
          name,
          layout,
          look,
          payload,
          updated_at: new Date().toISOString(),
        })
        .eq('id', current.id);
      if (error) throw error;
      // Publish only when OBS would see something different (a Name-only
      // edit changes nothing on air). Unknown baseline always publishes.
      const signature = layerContentSignature({
        element_type: current.element_type,
        layout,
        look,
        payload,
      });
      if (this.lastPublishedSig.get(clientId) !== signature) {
        this.lastPublishedSig.set(clientId, signature);
        void this.publishOverlayOutputs(this.draftItem()?.public_token, [
          current.public_token,
        ]).then((published) => {
          // Did not reach OBS — forget it so the next edit publishes again.
          if (!published) this.lastPublishedSig.delete(clientId);
        });
      }
      return true;
    } catch (error: unknown) {
      this.notification.handleError(this.transloco.translate('panel.errors.layerUpdate'), error);
      return false;
    } finally {
      this.layerContentPersistInFlight.delete(clientId);
    }
  }

  setLayerVisible(clientId: string, visible: boolean): void {
    const previous = this.draftLayers().find((layer) => layer.clientId === clientId);
    if (!previous || previous.visible === visible) return;
    this.draftLayers.update((list) =>
      list.map((layer) =>
        layer.clientId === clientId ? { ...layer, visible } : layer,
      ),
    );
  }

  reorderLayers(fromIndex: number, toIndex: number): void {
    if (fromIndex === toIndex) return;
    this.draftLayers.update((list) => {
      const next = [...list];
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= next.length ||
        toIndex >= next.length
      ) {
        return list;
      }
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next.map((layer, index) => ({ ...layer, sort_order: index }));
    });
  }

  async cueLayer(
    clientId: string,
    index: number | null,
    cursor: number,
  ): Promise<boolean> {
    const current = this.draftLayers().find((layer) => layer.clientId === clientId);
    if (!current) return false;

    this.zone.run(() => this.setDraftCue(clientId, index, cursor));

    // Time-based floor so a Panel reload (counter back to 0) still beats the
    // overlay's remembered seq.
    const seq = Math.max(
      (this.cueSeqByClient.get(clientId) ?? 0) + 1,
      Date.now(),
    );
    this.cueSeqByClient.set(clientId, seq);

    const layerId = current.id;
    const message: OverlayCueMessage = {
      kind: OVERLAY_CUE_KIND,
      layerId: layerId ?? clientId,
      index,
      cursor,
      seq,
    };
    void this.broadcastCue(
      [this.draftItem()?.public_token, current.public_token],
      message,
    );

    if (!layerId) return true;

    this.cueWriteQueue.set(clientId, { index, cursor });
    if (!this.cueFlushPromises.has(clientId)) {
      const flush = this.flushCueWrites(clientId, layerId).finally(() => {
        this.cueFlushPromises.delete(clientId);
      });
      this.cueFlushPromises.set(clientId, flush);
    }
    return true;
  }

  /**
   * Title On/Off and Live Push. Broadcast first, then a small RPC that only
   * writes `title.onAir` and `title.live` (same idea as a subtitle cue).
   */
  async setTitleAir(
    clientId: string,
    onAir: readonly string[],
    live: TitleLive,
  ): Promise<boolean> {
    const current = this.draftLayers().find((layer) => layer.clientId === clientId);
    if (!current?.payload.title) return false;

    const nextOnAir = [...onAir];
    const nextLive: TitleLive = { ...live };
    this.zone.run(() => {
      this.draftLayers.update((list) =>
        list.map((layer) =>
          layer.clientId === clientId && layer.payload.title
            ? {
                ...layer,
                payload: {
                  ...layer.payload,
                  title: {
                    ...layer.payload.title,
                    onAir: nextOnAir,
                    live: nextLive,
                  },
                },
              }
            : layer,
        ),
      );
    });

    const seq = Math.max(
      (this.titleSeqByClient.get(clientId) ?? 0) + 1,
      Date.now(),
    );
    this.titleSeqByClient.set(clientId, seq);
    const layerId = current.id;
    const message: OverlayTitleMessage = {
      kind: OVERLAY_TITLE_KIND,
      layerId: layerId ?? clientId,
      onAir: nextOnAir,
      live: nextLive,
      seq,
    };
    void this.broadcastTitle(
      [this.draftItem()?.public_token, current.public_token],
      message,
    );
    if (!layerId) return true;

    this.titleWriteQueue.set(clientId, { onAir: nextOnAir, live: nextLive });
    if (!this.titleFlushPromises.has(clientId)) {
      const flush = this.flushTitleWrites(clientId, layerId).finally(() => {
        this.titleFlushPromises.delete(clientId);
      });
      this.titleFlushPromises.set(clientId, flush);
    }
    return true;
  }

  async patchLayerPayload(
    clientId: string,
    payload: LayerPayload,
  ): Promise<boolean> {
    const current = this.draftLayers().find((layer) => layer.clientId === clientId);
    if (!current) return false;

    const nextDraft: LayerPayload = {
      ...current.payload,
      lines: [...payload.lines],
      index: payload.index,
      cursor: payload.cursor,
    };

    this.zone.run(() => {
      this.draftLayers.update((list) =>
        list.map((layer) =>
          layer.clientId === clientId
            ? { ...layer, payload: nextDraft }
            : layer,
        ),
      );
    });

    const layerId = current.id;
    if (!layerId) return true;

    // Layer content is always Live, so the draft payload is what goes to DB.
    try {
      const { error } = await this.supabase
        .from('livestrap_layer')
        .update({
          payload: nextDraft,
          updated_at: new Date().toISOString(),
        })
        .eq('id', layerId);
      if (error) throw error;
      // Lines changed: always publish, and forget the content signature so
      // the next desk edit re-publishes once (never skip on a stale baseline).
      this.lastPublishedSig.delete(clientId);
      void this.publishOverlayOutputs(this.draftItem()?.public_token, [
        current.public_token,
      ]);
      return true;
    } catch (error: unknown) {
      this.notification.handleError(this.transloco.translate('panel.errors.cueSubtitle'), error);
      return false;
    }
  }

  async patchLayerTransition(
    clientId: string,
    durationMs: unknown,
  ): Promise<boolean> {
    const current = this.draftLayers().find((layer) => layer.clientId === clientId);
    if (!current) return false;
    const ms = normalizeDurationMs(durationMs);
    const nextDraft: LayerPayload = {
      ...current.payload,
      transition: { duration_ms: ms },
    };

    this.zone.run(() => {
      this.draftLayers.update((list) =>
        list.map((layer) =>
          layer.clientId === clientId
            ? { ...layer, payload: nextDraft }
            : layer,
        ),
      );
    });

    if (!current.id) return true;

    // Local draft is already updated. The DB write + publish are coalesced
    // (latest wins) so typing or wheel scrubbing the ms field sends one write.
    const previous = this.transitionPersistTimers.get(clientId);
    if (previous !== undefined) window.clearTimeout(previous);
    this.transitionPersistTimers.set(
      clientId,
      window.setTimeout(() => {
        this.transitionPersistTimers.delete(clientId);
        void this.persistLayerTransition(clientId);
      }, LAYER_CONTENT_AUTOSAVE_MS),
    );
    return true;
  }

  private async persistLayerTransition(clientId: string): Promise<boolean> {
    await this.waitForPendingCueWrites();
    await this.waitForPendingTitleWrites();
    const current = this.draftLayers().find((layer) => layer.clientId === clientId);
    const layerId = current?.id;
    if (!current || !layerId) return false;
    try {
      const { error } = await this.supabase
        .from('livestrap_layer')
        .update({
          payload: current.payload,
          updated_at: new Date().toISOString(),
        })
        .eq('id', layerId);
      if (error) throw error;
      this.lastPublishedSig.delete(clientId);
      void this.publishOverlayOutputs(this.draftItem()?.public_token, [
        current.public_token,
      ]);
      return true;
    } catch (error: unknown) {
      this.notification.handleError(this.transloco.translate('panel.errors.cueFade'), error);
      return false;
    }
  }

  /**
   * Same as adding an Element: a new draft row, filled from `source`,
   * inserted just after it. Studio Take / Direct autosave writes it.
   */
  duplicateLayerInDraft(source: LayerDraft): LayerDraft | null {
    const index = this.draftLayers().findIndex(
      (row) => row.clientId === source.clientId,
    );
    if (index < 0) {
      this.notification.handleError(this.transloco.translate('panel.errors.copyLayerMissing'));
      return null;
    }
    const copy = duplicateLayerDraft(source, index + 1);
    const copiedFrom = source.name?.trim() || this.transloco.translate(elementLabelKey(source.element_type));
    copy.name = this.transloco.translate('panel.layer.copyName', { name: copiedFrom });
    this.draftLayers.update((list) => {
      const next = [...list];
      next.splice(index + 1, 0, copy);
      return next.map((row, sortOrder) => ({ ...row, sort_order: sortOrder }));
    });
    this.notification.showSuccess(this.transloco.translate('panel.toast.layerCopied'));
    return copy;
  }

  async copyLayerToPackage(
    source: LayerDraft,
    targetPackageId: string,
  ): Promise<Layer | null> {
    const target = this.packages().find(
      (pkg) => pkg.id === targetPackageId,
    );
    if (!target) {
      this.notification.handleError(this.transloco.translate('panel.errors.copyTargetMissing'));
      return null;
    }

    const copiedPayload = copiedLayerPayload(source);
    const siblings = this.layers().filter(
      (layer) => layer.package_id === targetPackageId,
    );
    const sortOrder =
      siblings.length > 0
        ? Math.max(...siblings.map((layer) => layer.sort_order)) + 1
        : 0;
    const row = {
      package_id: targetPackageId,
      element_type: source.element_type,
      public_token: createPublicToken(),
      name: source.name?.trim() ?? '',
      layout: { ...source.layout },
      payload: copiedPayload,
      visible: source.visible,
      look: normalizeLayerLook(source.look),
      sort_order: sortOrder,
      status: source.status,
    };

    this.loading.set(true);
    try {
      const { data, error } = await this.supabase
        .from('livestrap_layer')
        .insert(row)
        .select()
        .single();
      if (error) throw error;
      const saved = normalizeLayer(data);
      if (!saved) throw new Error('Copied layer row was incomplete');

      return this.zone.run(() => {
        this.layers.update((list) => [...list, saved]);
        this.loading.set(false);
        // Target may be on air in OBS right now — don't wait for the 30s poll.
        void this.publishOverlayOutputs(target.public_token, [
          saved.public_token,
        ]);
        this.notification.showSuccess(
          this.transloco.translate('panel.toast.copiedTo', { name: target.name }),
        );
        return saved;
      });
    } catch (error: unknown) {
      this.notification.handleError(this.transloco.translate('panel.errors.copyLayer'), error);
      return this.zone.run(() => {
        this.loading.set(false);
        return null;
      });
    }
  }

  /** Uploads a Logo image to the public `livestrap-logo` Storage bucket and
   * returns its public URL — never embed image bytes in `payload.imageUrl`
   * (see livestrap.constants.ts LOGO_BUCKET for why: the overlay polls forever). */
  async uploadLogoImage(layerToken: string, file: File): Promise<string | null> {
    // Members only. The bucket policy is the real check; this avoids a raw
    // "row-level security" error for a guest.
    if (!this.auth.hasAccess()) {
      this.notification.handleError(this.transloco.translate('panel.errors.memberUpload'));
      return null;
    }
    const ext = file.type === 'image/webp' ? 'webp' : 'png';
    const folder = layerToken.replace(/[^a-zA-Z0-9_-]/g, '') || 'logo';
    const path = `${folder}/${Date.now()}.${ext}`;
    try {
      const { error: uploadError } = await this.supabase.storage
        .from(LOGO_BUCKET)
        .upload(path, file, {
          contentType: file.type,
          cacheControl: '31536000',
          upsert: false,
        });
      if (uploadError) throw uploadError;
      const { data } = this.supabase.storage
        .from(LOGO_BUCKET)
        .getPublicUrl(path);
      return data.publicUrl;
    } catch (error: unknown) {
      this.notification.handleError(this.transloco.translate('panel.errors.logoUpload'), error);
      return null;
    }
  }

  private setDraftCue(
    clientId: string,
    index: number | null,
    cursor: number,
  ): void {
    this.draftLayers.update((list) =>
      list.map((layer) =>
        layer.clientId === clientId
          ? { ...layer, payload: { ...layer.payload, index, cursor } }
          : layer,
      ),
    );
  }

  private async flushCueWrites(
    clientId: string,
    layerId: string,
  ): Promise<void> {
    try {
      while (this.cueWriteQueue.has(clientId)) {
        while (this.layerContentPersistInFlight.has(clientId)) {
          await new Promise<void>((resolve) => window.setTimeout(resolve, 40));
        }
        const next = this.cueWriteQueue.get(clientId);
        if (!next) break;
        this.cueWriteQueue.delete(clientId);
        const { error } = await this.supabase.rpc('livestrap_layer_set_cue', {
          p_layer_id: layerId,
          p_index: next.index,
          p_cursor: next.cursor,
        });
        if (error) {
          const source = this.draftLayers().find(
            (layer) => layer.clientId === clientId,
          )?.payload;
          if (!source) throw error;
          const { error: fallbackError } = await this.supabase
            .from('livestrap_layer')
            .update({
              payload: {
                ...source,
                lines: [...source.lines],
                index: next.index,
                cursor: next.cursor,
              },
              updated_at: new Date().toISOString(),
            })
            .eq('id', layerId);
          if (fallbackError) throw error;
        }
        if (this.cueWriteQueue.has(clientId)) continue;
        this.zone.run(() =>
          this.setDraftCue(clientId, next.index, next.cursor),
        );
        const current = this.draftLayers().find(
          (layer) => layer.clientId === clientId,
        );
        void this.broadcastCue(
          [this.draftItem()?.public_token, current?.public_token],
          {
            kind: OVERLAY_CUE_KIND,
            layerId,
            index: next.index,
            cursor: next.cursor,
            seq: this.cueSeqByClient.get(clientId) ?? 0,
          },
        );
      }
    } catch (error: unknown) {
      this.notification.handleError(this.transloco.translate('panel.errors.cueSubtitle'), error);
    }
  }

  private async broadcastCue(
    tokens: (string | null | undefined)[],
    message: OverlayCueMessage,
  ): Promise<void> {
    const unique = [
      ...new Set(tokens.filter((token): token is string => !!token)),
    ];
    await Promise.all(
      unique.map(async (token) => {
        const channel = await this.ensureOverlaySendChannel(token);
        if (!channel) return;
        const result = await channel.send({
          type: 'broadcast',
          event: OVERLAY_BROADCAST_EVENT,
          payload: message,
        });
        // Panel On air only follows a cue that really reached the channel.
        if (result === 'ok' && token === this.draftItem()?.public_token) {
          this.zone.run(() => this.onAirCue.set(message));
        }
      }),
    );
  }

  private async waitForPendingCueWrites(): Promise<void> {
    const pending = [...this.cueFlushPromises.values()];
    if (pending.length === 0) return;
    await Promise.all(pending);
  }

  private async flushTitleWrites(
    clientId: string,
    layerId: string,
  ): Promise<void> {
    try {
      while (this.titleWriteQueue.has(clientId)) {
        while (this.layerContentPersistInFlight.has(clientId)) {
          await new Promise<void>((resolve) => window.setTimeout(resolve, 40));
        }
        const next = this.titleWriteQueue.get(clientId);
        if (!next) break;
        this.titleWriteQueue.delete(clientId);
        const { error } = await this.supabase.rpc('livestrap_layer_set_title_air', {
          p_layer_id: layerId,
          p_on_air: next.onAir,
          p_live: next.live,
        });
        if (error) {
          const source = this.draftLayers().find(
            (layer) => layer.clientId === clientId,
          )?.payload;
          if (!source?.title) throw error;
          const { error: fallbackError } = await this.supabase
            .from('livestrap_layer')
            .update({
              payload: {
                ...source,
                title: {
                  ...source.title,
                  onAir: [...next.onAir],
                  live: { ...next.live },
                },
              },
              updated_at: new Date().toISOString(),
            })
            .eq('id', layerId);
          if (fallbackError) throw error;
        }
        if (this.titleWriteQueue.has(clientId)) continue;
        const current = this.draftLayers().find(
          (layer) => layer.clientId === clientId,
        );
        void this.broadcastTitle(
          [this.draftItem()?.public_token, current?.public_token],
          {
            kind: OVERLAY_TITLE_KIND,
            layerId,
            onAir: [...next.onAir],
            live: { ...next.live },
            seq: this.titleSeqByClient.get(clientId) ?? 0,
          },
        );
      }
    } catch (error: unknown) {
      this.notification.handleError(this.transloco.translate('panel.errors.titleAir'), error);
    }
  }

  private async broadcastTitle(
    tokens: (string | null | undefined)[],
    message: OverlayTitleMessage,
  ): Promise<void> {
    this.latestTitleByLayer.set(message.layerId, {
      message,
      at: Date.now(),
    });
    const unique = [
      ...new Set(tokens.filter((token): token is string => !!token)),
    ];
    await Promise.all(
      unique.map(async (token) => {
        const channel = await this.ensureOverlaySendChannel(token);
        if (!channel) return;
        const result = await channel.send({
          type: 'broadcast',
          event: OVERLAY_BROADCAST_EVENT,
          payload: message,
        });
        if (result === 'ok' && token === this.draftItem()?.public_token) {
          this.zone.run(() => this.onAirTitle.set(message));
        }
      }),
    );
  }

  private async waitForPendingTitleWrites(): Promise<void> {
    const pending = [...this.titleFlushPromises.values()];
    if (pending.length === 0) return;
    await Promise.all(pending);
  }

  async fetchPublicOutput(token: string): Promise<PublicOutput | null> {
    return (await this.fetchPublicOutputResult(token)).output;
  }

  /**
   * `ok: false` = the request failed (network / RPC error) — callers must not
   * treat that as "nothing on air". `ok: true, output: null` = token is gone.
   */
  async fetchPublicOutputResult(
    token: string,
  ): Promise<{ ok: boolean; output: PublicOutput | null }> {
    try {
      const { data, error } = await this.supabase.rpc(
        'livestrap_get_output_by_token',
        { p_token: token },
      );
      if (error) throw error;
      return { ok: true, output: normalizePublicOutput(data) };
    } catch {
      return { ok: false, output: null };
    }
  }

  /**
   * Safety-poll state (content `rev` + stored cues, a few hundred bytes).
   * `undefined` = request failed or RPC missing; `null` = token is gone.
   */
  async fetchPublicOutputState(
    token: string,
  ): Promise<OutputState | null | undefined> {
    try {
      const { data, error } = await this.supabase.rpc(
        'livestrap_get_output_state_by_token',
        { p_token: token },
      );
      if (error) throw error;
      if (data == null) return null;
      return normalizeOutputState(data) ?? undefined;
    } catch {
      return undefined;
    }
  }

  /**
   * Overlay side. `onResubscribed` fires when the channel rejoins after a
   * drop (not on the first join) so the caller can catch up on missed messages.
   * The overlay also announces itself via Presence so the Panel can skip
   * publishing Layer tokens that nobody is watching.
   */
  subscribeOverlayOutput(
    token: string,
    onSync: (output: PublicOutput | null) => void,
    onCue?: (cue: OverlayCueMessage) => void,
    onResubscribed?: () => void,
    onTitle?: (title: OverlayTitleMessage) => void,
  ): void {
    void this.unsubscribeOverlayOutput();
    if (!token) return;
    const channel = this.supabase.channel(outputChannelName(token));
    let joinedBefore = false;
    channel
      .on(
        'broadcast',
        { event: OVERLAY_BROADCAST_EVENT },
        (message: { payload?: unknown }) => {
          if (isOverlayCueMessage(message.payload)) {
            const cue = message.payload;
            this.zone.run(() => onCue?.(cue));
            return;
          }
          if (isOverlayTitleMessage(message.payload)) {
            const title = message.payload;
            this.zone.run(() => onTitle?.(title));
            return;
          }
          const output = normalizePublicOutput(message.payload);
          this.zone.run(() => onSync(output));
        },
      )
      // Binding a Presence listener is what turns Presence on for this join.
      .on('presence', { event: 'sync' }, () => undefined)
      .subscribe((status) => {
        if (status !== 'SUBSCRIBED') return;
        void channel.track({ role: OVERLAY_PRESENCE_ROLE });
        if (joinedBefore) {
          this.zone.run(() => onResubscribed?.());
        }
        joinedBefore = true;
      });
    this.overlayListenChannel = channel;
  }

  async unsubscribeOverlayOutput(): Promise<void> {
    if (!this.overlayListenChannel) return;
    const channel = this.overlayListenChannel;
    this.overlayListenChannel = null;
    await this.supabase.removeChannel(channel);
  }

  /**
   * Publish the DB's output to overlays. The Package token always publishes
   * (that is what OBS uses, and an overlay that was not refreshed after a
   * deploy does not announce Presence). Layer tokens publish only when an
   * overlay is listening — or when we cannot tell (fail-open).
   * Resolves `false` when any attempted publish did not reach the channel.
   */
  private async publishOverlayOutputs(
    packageToken: string | null | undefined,
    layerTokens: (string | null | undefined)[],
  ): Promise<boolean> {
    await this.waitForPendingCueWrites();
    await this.waitForPendingTitleWrites();
    const layers = [
      ...new Set(
        layerTokens.filter(
          (token): token is string => !!token && token !== packageToken,
        ),
      ),
    ];
    const results = await Promise.all([
      packageToken
        ? this.publishOverlayOutput(packageToken)
        : Promise.resolve(true),
      ...layers.map(async (token) =>
        (await this.hasOverlayListener(token))
          ? this.publishOverlayOutput(token)
          : true,
      ),
    ]);
    return results.every(Boolean);
  }

  private async publishOverlayOutput(token: string): Promise<boolean> {
    const channel = await this.ensureOverlaySendChannel(token);
    if (!channel) return false;
    const startedAt = Date.now();
    const { ok, output } = await this.fetchPublicOutputResult(token);
    // A failed read must never look like "nothing on air" to OBS.
    if (!ok) return false;
    const live = this.withNewerTitles(output, startedAt);
    const result = await channel.send({
      type: 'broadcast',
      event: OVERLAY_BROADCAST_EVENT,
      payload: live ?? {},
    });
    // Panel On air = the exact output that just reached OBS.
    if (result === 'ok' && token === this.draftItem()?.public_token) {
      this.zone.run(() => this.onAirOutput.set(live));
    }
    return result === 'ok';
  }

  /**
   * A Title On/Off that landed while this fetch was in flight is newer than
   * the row the RPC just returned. Keep it so the snapshot does not step back.
   */
  private withNewerTitles(
    output: PublicOutput | null,
    startedAt: number,
  ): PublicOutput | null {
    if (!output) return output;
    let changed = false;
    const layers = output.layers.map((layer) => {
      const seen = this.latestTitleByLayer.get(layer.id);
      if (!seen || seen.at < startedAt || !layer.payload.title) return layer;
      changed = true;
      return {
        ...layer,
        payload: {
          ...layer.payload,
          title: {
            ...layer.payload.title,
            onAir: [...seen.message.onAir],
            live: { ...seen.message.live },
          },
        },
      };
    });
    return changed ? { ...output, layers } : output;
  }

  /**
   * Is an overlay watching this token? Any doubt (channel or Presence not
   * ready within the wait) counts as "yes" so we over-publish, never miss.
   */
  private async hasOverlayListener(token: string): Promise<boolean> {
    const channel = await this.ensureOverlaySendChannel(token);
    const synced = this.overlayPresenceSynced.get(token);
    if (!channel || !synced) return true;
    const ready = await Promise.race([
      synced,
      new Promise<boolean>((resolve) =>
        window.setTimeout(() => resolve(false), PRESENCE_SYNC_WAIT_MS),
      ),
    ]);
    if (!ready) return true;
    return Object.values(channel.presenceState<{ role?: string }>()).some(
      (metas) =>
        metas.some((meta) => meta.role === OVERLAY_PRESENCE_ROLE),
    );
  }

  /**
   * Leave the Panel's send channels (e.g. when the Panel closes). They are
   * re-joined lazily on the next publish / cue, so behaviour is unchanged.
   */
  async releaseOverlaySendChannels(): Promise<void> {
    const channels = [...this.overlaySendChannels.values()];
    this.overlaySendChannels.clear();
    this.overlayPresenceSynced.clear();
    await Promise.all(
      channels.map((channel) => this.supabase.removeChannel(channel)),
    );
  }

  private async ensureOverlaySendChannel(
    token: string,
  ): Promise<RealtimeChannel | null> {
    const existing = this.overlaySendChannels.get(token);
    if (existing) return existing;
    const pending = this.overlaySendJoins.get(token);
    if (pending) return pending;

    const join = this.joinOverlaySendChannel(token);
    this.overlaySendJoins.set(token, join);
    try {
      return await join;
    } finally {
      this.overlaySendJoins.delete(token);
    }
  }

  private async joinOverlaySendChannel(
    token: string,
  ): Promise<RealtimeChannel | null> {
    const channel = this.supabase.channel(outputChannelName(token));
    // Presence is read-only here: the Panel never tracks, it only checks
    // whether an overlay has (resolves on the first Presence sync).
    let markSynced: (value: boolean) => void = () => undefined;
    const synced = new Promise<boolean>((resolve) => {
      markSynced = resolve;
    });
    channel.on('presence', { event: 'sync' }, () => markSynced(true));
    const joined = await new Promise<boolean>((resolve) => {
      const timer = window.setTimeout(() => resolve(false), 4000);
      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          window.clearTimeout(timer);
          resolve(true);
          return;
        }
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          window.clearTimeout(timer);
          this.overlaySendChannels.delete(token);
          this.overlayPresenceSynced.delete(token);
          resolve(false);
        }
      });
    });
    if (!joined) {
      void this.supabase.removeChannel(channel);
      return null;
    }
    this.overlaySendChannels.set(token, channel);
    this.overlayPresenceSynced.set(token, synced);
    return channel;
  }
}
