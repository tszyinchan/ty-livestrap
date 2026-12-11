import { ChangeDetectionStrategy, Component, effect, input, OnDestroy, signal, untracked } from '@angular/core';
import { LayerView } from './layer-view';
import { Stage } from './stage';
import {
  CUT_DURATION_MS,
  DEFAULT_DURATION_MS,
  PackageLook,
  PreviewBackdrop,
} from './livestrap.constants';
import {
  Layer,
  OverlayCueMessage,
  OverlayTitleMessage,
  PublicOutput,
} from './livestrap.model';
import { layerIsMono, normalizeDurationMs, normalizeLook } from './livestrap.util';

/**
 * What OBS has on air. Used by the public overlay (`/o/:token`) and by the
 * Panel's On air monitor, so both render the same data with the same
 * staging (fade in / out, cue patches, Look).
 */
@Component({
  selector: 'app-program',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Stage, LayerView],
  templateUrl: './program.html',
  styleUrl: './program.scss',
  host: {
    '[class.preview]': 'preview()',
  },
})
export class Program implements OnDestroy {
  readonly output = input<PublicOutput | null>(null);
  readonly cue = input<OverlayCueMessage | null>(null);
  readonly titleAir = input<OverlayTitleMessage | null>(null);
  readonly preview = input(false);
  readonly backdrop = input(PreviewBackdrop.Dim);
  readonly label = input('');

  readonly stagedLayers = signal<Layer[]>([]);
  readonly durationMs = signal(DEFAULT_DURATION_MS);
  readonly look = signal(PackageLook.Color);
  readonly layerIsMono = layerIsMono;

  private fadeId = 0;
  private lastHash = '';
  private hadOutput = false;
  private lastCueSeq = new Map<string, number>();

  constructor() {
    effect(() => {
      const output = this.output();
      untracked(() => {
        // First real output after nothing paints instantly (no fade-in).
        const instant = !this.hadOutput;
        this.hadOutput = output !== null;
        this.applyOutput(output, instant);
      });
    });
    effect(() => {
      const cue = this.cue();
      if (!cue) return;
      untracked(() => this.applyCue(cue));
    });
    effect(() => {
      const titleAir = this.titleAir();
      if (!titleAir) return;
      untracked(() => this.applyTitle(titleAir));
    });
  }

  ngOnDestroy(): void {
    window.clearTimeout(this.fadeId);
  }

  private applyCue(cue: OverlayCueMessage): void {
    const applied = this.lastCueSeq.get(cue.layerId) ?? 0;
    if (cue.seq <= applied) return;
    this.lastCueSeq.set(cue.layerId, cue.seq);

    const current = this.stagedLayers();
    const at = current.findIndex(
      (layer) => layer.id === cue.layerId,
    );
    if (at < 0) return;

    const layer = current[at];
    if (
      layer.payload.index === cue.index &&
      layer.payload.cursor === cue.cursor
    ) {
      return;
    }

    const next = [...current];
    next[at] = {
      ...layer,
      payload: {
        ...layer.payload,
        index: cue.index,
        cursor: cue.cursor,
      },
    };
    this.stagedLayers.set(next);
    this.lastHash = outputHash(next.filter((row) => row.visible));
  }

  private applyTitle(message: OverlayTitleMessage): void {
    const applied = this.lastCueSeq.get(message.layerId) ?? 0;
    if (message.seq <= applied) return;
    this.lastCueSeq.set(message.layerId, message.seq);

    const current = this.stagedLayers();
    const at = current.findIndex(
      (layer) => layer.id === message.layerId,
    );
    if (at < 0) return;
    const layer = current[at];
    if (!layer.payload.title) return;
    const title = layer.payload.title;
    const sameAir =
      title.onAir.length === message.onAir.length &&
      title.onAir.every((id, index) => id === message.onAir[index]);
    const live = title.live;
    const sameLive =
      live.a === message.live.a &&
      live.b === message.live.b &&
      live.source === message.live.source &&
      live.on === message.live.on;
    if (sameAir && sameLive) return;

    const next = [...current];
    next[at] = {
      ...layer,
      payload: {
        ...layer.payload,
        title: {
          ...title,
          onAir: [...message.onAir],
          live: { ...message.live },
        },
      },
    };
    this.stagedLayers.set(next);
    this.lastHash = outputHash(next.filter((row) => row.visible));
  }

  private applyOutput(live: PublicOutput | null, instant: boolean): void {
    const durationMs = normalizeDurationMs(live?.durationMs);
    this.durationMs.set(durationMs);
    this.look.set(normalizeLook(live?.look));
    this.applyIncoming(live?.layers ?? [], instant, durationMs);
  }

  private applyIncoming(
    incoming: Layer[],
    instant: boolean,
    durationMs: number,
  ): void {
    const hash = outputHash(incoming);
    if (hash === this.lastHash) return;
    this.lastHash = hash;

    const incomingById = new Map(
      incoming.map((layer) => [layer.id, layer]),
    );
    const current = this.stagedLayers();
    const currentById = new Map(
      current.map((layer) => [layer.id, layer]),
    );
    const fadeInIds = new Set<string>();
    const fadeOutIds = new Set<string>();
    const next: Layer[] = [];
    const cut = durationMs <= CUT_DURATION_MS;

    for (const layer of incoming) {
      const previous = currentById.get(layer.id);
      const stayOn = !!previous?.visible;
      if (instant || stayOn || cut) {
        next.push({ ...layer, visible: true });
      } else {
        next.push({ ...layer, visible: false });
        fadeInIds.add(layer.id);
      }
    }

    for (const staged of current) {
      if (incomingById.has(staged.id)) continue;
      if (cut) continue;
      next.push({ ...staged, visible: false });
      fadeOutIds.add(staged.id);
    }

    this.stagedLayers.set(next);

    if (fadeInIds.size > 0) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          this.stagedLayers.update((list) =>
            list.map((layer) =>
              fadeInIds.has(layer.id)
                ? { ...layer, visible: true }
                : layer,
            ),
          );
        });
      });
    }

    window.clearTimeout(this.fadeId);
    if (fadeOutIds.size === 0) return;
    this.fadeId = window.setTimeout(() => {
      this.stagedLayers.update((list) =>
        list.filter((layer) => !fadeOutIds.has(layer.id)),
      );
    }, durationMs);
  }
}

function outputHash(layers: Layer[]): string {
  return JSON.stringify(
    layers.map((layer) => ({
      id: layer.id,
      type: layer.element_type,
      layout: layer.layout,
      payload: layer.payload,
      look: layer.look,
      sort: layer.sort_order,
    })),
  );
}
