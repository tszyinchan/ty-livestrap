import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  ViewEncapsulation,
  inject,
  signal,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { Program } from '../../core/livestrap/program';
import {
  OVERLAY_CUE_KIND,
  OVERLAY_SAFETY_POLL_MS,
  OVERLAY_TITLE_KIND,
} from '../../core/livestrap/livestrap.constants';
import {
  OutputState,
  OutputStateCue,
  OutputStateTitle,
  OverlayCueMessage,
  OverlayTitleMessage,
  PublicOutput,
  TitleLive,
} from '../../core/livestrap/livestrap.model';
import { LivestrapService } from '../../core/livestrap/livestrap.service';
import { PANEL_ZONE_CLASS, PUBLIC_ZONE_CLASS } from '../../core/zone/zone';

/**
 * Added to `<html>` while the overlay is open so its SCSS can make the page
 * and body transparent. Documented DOM exception: a component cannot style
 * `<html>` / `<body>` through its own bindings.
 */
const OVERLAY_HTML_CLASS = 'ls-overlay-on';

/** A cue that arrived over Realtime, with when (performance.now) it did. */
interface BroadcastCue {
  index: number | null;
  cursor: number;
  at: number;
}

/** The cue a subtitle Layer is showing right now. */
interface ShownCue {
  index: number | null;
  cursor: number;
}

/** First time the DB cue disagreed with what is on screen (see checkCueDrift). */
interface CueDrift {
  key: string;
  at: number;
}

interface ShownTitle {
  onAir: string[];
  liveOn: boolean;
}

interface BroadcastTitle {
  onAir: string[];
  live: TitleLive;
  at: number;
}

/**
 * Public OBS page. Fetch / Realtime only; staging lives in Program.
 *
 * Realtime delivers everything live. The 30s safety poll is cheap: it asks
 * for a tiny state (content `rev` + stored cues) and only downloads the full
 * output when `rev` changed. Firing cues never changes `rev`.
 */
@Component({
  selector: 'app-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Program],
  templateUrl: './overlay.html',
  styleUrl: './overlay.scss',
  encapsulation: ViewEncapsulation.None,
})
export class Overlay implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private livestrap = inject(LivestrapService);
  private title = inject(Title);
  private document = inject(DOCUMENT);

  readonly output = signal<PublicOutput | null>(null);
  readonly cue = signal<OverlayCueMessage | null>(null);
  readonly titleAir = signal<OverlayTitleMessage | null>(null);

  private safetyPollId = 0;
  private token = '';
  private firstPaint = true;
  private refreshing = false;
  /** Content signature of the output on screen ('' = unknown → next poll downloads). */
  private lastRev = '';
  private broadcastCues = new Map<string, BroadcastCue>();
  private shownCues = new Map<string, ShownCue>();
  private cueSeq = new Map<string, number>();
  private drift = new Map<string, CueDrift>();
  private broadcastTitles = new Map<string, BroadcastTitle>();
  private shownTitles = new Map<string, ShownTitle>();
  private titleSeq = new Map<string, number>();
  private titleDrift = new Map<string, CueDrift>();

  ngOnInit(): void {
    this.document.documentElement.classList.remove(PUBLIC_ZONE_CLASS, PANEL_ZONE_CLASS);
    this.document.documentElement.classList.add(OVERLAY_HTML_CLASS);
    this.title.setTitle('');
    this.token = this.route.snapshot.paramMap.get('token') ?? '';
    this.livestrap.subscribeOverlayOutput(
      this.token,
      (output) => this.applySnapshot(output),
      (cue) => this.applyBroadcastCue(cue),
      // Channel rejoined after a drop: catch up on whatever was missed.
      () => void this.refresh(true),
      (title) => this.applyBroadcastTitle(title),
    );
    void this.refresh();
    this.safetyPollId = window.setInterval(() => {
      void this.refresh();
    }, OVERLAY_SAFETY_POLL_MS);
  }

  ngOnDestroy(): void {
    window.clearInterval(this.safetyPollId);
    void this.livestrap.unsubscribeOverlayOutput();
    this.document.documentElement.classList.remove(OVERLAY_HTML_CLASS);
  }

  private async refresh(force = false): Promise<void> {
    if (!this.token) {
      this.output.set(null);
      return;
    }
    if (this.refreshing && !force) return;
    this.refreshing = true;
    try {
      if (!force && !this.firstPaint) {
        const startedAt = performance.now();
        const state = await this.livestrap.fetchPublicOutputState(this.token);
        // Request failed: keep what is on air and try again next tick.
        if (state === undefined && this.lastRev) return;
        if (state && state.rev === this.lastRev) {
          this.checkCueDrift(state, startedAt);
          this.checkTitleDrift(state, startedAt);
          return;
        }
        // Token gone (null), content changed, or no `rev` known yet.
      }
      await this.fetchFull();
    } finally {
      this.refreshing = false;
    }
  }

  private async fetchFull(): Promise<void> {
    const startedAt = performance.now();
    const { ok, output } = await this.livestrap.fetchPublicOutputResult(this.token);
    // A failed request is not "nothing on air": keep the current picture.
    if (!ok && !this.firstPaint) return;
    this.applySnapshot(
      this.keepNewerTitles(this.keepNewerCues(output, startedAt), startedAt),
    );
    this.firstPaint = false;
  }

  private applySnapshot(output: PublicOutput | null): void {
    this.lastRev = output?.rev ?? '';
    this.shownCues.clear();
    this.drift.clear();
    this.shownTitles.clear();
    this.titleDrift.clear();
    for (const layer of output?.layers ?? []) {
      const title = layer.payload.title;
      if (title) {
        this.shownTitles.set(layer.id, {
          onAir: [...title.onAir],
          liveOn: title.live.on,
        });
      }
    }
    for (const layer of output?.layers ?? []) {
      if (typeof layer.payload.cursor !== 'number') continue;
      this.shownCues.set(layer.id, {
        index: layer.payload.index ?? null,
        cursor: layer.payload.cursor,
      });
    }
    this.output.set(output);
  }

  private applyBroadcastCue(cue: OverlayCueMessage): void {
    if (cue.seq > (this.cueSeq.get(cue.layerId) ?? 0)) {
      this.cueSeq.set(cue.layerId, cue.seq);
      this.broadcastCues.set(cue.layerId, {
        index: cue.index,
        cursor: cue.cursor,
        at: performance.now(),
      });
      this.shownCues.set(cue.layerId, { index: cue.index, cursor: cue.cursor });
      this.drift.delete(cue.layerId);
    }
    // Program still de-dupes by seq, so a stale cue is harmless there.
    this.cue.set(cue);
  }

  /**
   * A full download can be older than a cue that arrived while it was in
   * flight. Keep the newer broadcast cue so the caption never steps back.
   */
  private keepNewerCues(
    output: PublicOutput | null,
    startedAt: number,
  ): PublicOutput | null {
    if (!output) return output;
    let changed = false;
    const layers = output.layers.map((layer) => {
      const seen = this.broadcastCues.get(layer.id);
      if (!seen || seen.at <= startedAt) return layer;
      changed = true;
      return {
        ...layer,
        payload: { ...layer.payload, index: seen.index, cursor: seen.cursor },
      };
    });
    return changed ? { ...output, layers } : output;
  }

  /**
   * Recover a cue whose broadcast was lost. The Panel broadcasts first and
   * writes the DB a moment later, so one poll can legitimately read an older
   * cue. Only a disagreement seen on two polls in a row, with no newer
   * broadcast cue in between, is treated as real and applied.
   */
  private checkCueDrift(state: OutputState, startedAt: number): void {
    for (const stored of state.cues) {
      const shown = this.shownCues.get(stored.id);
      if (!shown) continue;
      if (shown.index === stored.index && shown.cursor === stored.cursor) {
        this.drift.delete(stored.id);
        continue;
      }
      const seenAt = this.broadcastCues.get(stored.id)?.at ?? 0;
      if (seenAt > startedAt) {
        // A newer cue arrived during this poll: the DB write is just behind.
        this.drift.delete(stored.id);
        continue;
      }
      const key = `${stored.index}|${stored.cursor}`;
      const first = this.drift.get(stored.id);
      if (first && first.key === key && seenAt <= first.at) {
        this.drift.delete(stored.id);
        this.applyDriftCue(stored);
        continue;
      }
      this.drift.set(stored.id, { key, at: startedAt });
    }
  }

  private applyDriftCue(stored: OutputStateCue): void {
    // Just above anything seen, so Program accepts it but the Panel's next
    // real cue (always higher) still wins.
    const seq = (this.cueSeq.get(stored.id) ?? 0) + 1;
    this.cueSeq.set(stored.id, seq);
    this.shownCues.set(stored.id, {
      index: stored.index,
      cursor: stored.cursor,
    });
    this.cue.set({
      kind: OVERLAY_CUE_KIND,
      layerId: stored.id,
      index: stored.index,
      cursor: stored.cursor,
      seq,
    });
  }

  private applyBroadcastTitle(message: OverlayTitleMessage): void {
    if (message.seq > (this.titleSeq.get(message.layerId) ?? 0)) {
      this.titleSeq.set(message.layerId, message.seq);
      this.broadcastTitles.set(message.layerId, {
        onAir: [...message.onAir],
        live: { ...message.live },
        at: performance.now(),
      });
      this.shownTitles.set(message.layerId, {
        onAir: [...message.onAir],
        liveOn: message.live.on,
      });
      this.titleDrift.delete(message.layerId);
    }
    this.titleAir.set(message);
  }

  private keepNewerTitles(
    output: PublicOutput | null,
    startedAt: number,
  ): PublicOutput | null {
    if (!output) return output;
    let changed = false;
    const layers = output.layers.map((layer) => {
      const seen = this.broadcastTitles.get(layer.id);
      if (!seen || seen.at <= startedAt || !layer.payload.title) return layer;
      changed = true;
      return {
        ...layer,
        payload: {
          ...layer.payload,
          title: {
            ...layer.payload.title,
            onAir: [...seen.onAir],
            live: { ...seen.live },
          },
        },
      };
    });
    return changed ? { ...output, layers } : output;
  }

  private checkTitleDrift(state: OutputState, startedAt: number): void {
    for (const stored of state.titles) {
      const shown = this.shownTitles.get(stored.id);
      if (!shown) continue;
      if (titleAirKey(shown.onAir, shown.liveOn) === titleAirKey(stored.onAir, stored.liveOn)) {
        this.titleDrift.delete(stored.id);
        continue;
      }
      const seenAt = this.broadcastTitles.get(stored.id)?.at ?? 0;
      if (seenAt > startedAt) {
        this.titleDrift.delete(stored.id);
        continue;
      }
      const key = titleAirKey(stored.onAir, stored.liveOn);
      const first = this.titleDrift.get(stored.id);
      if (first && first.key === key && seenAt <= first.at) {
        this.titleDrift.delete(stored.id);
        this.applyDriftTitle(stored);
        continue;
      }
      this.titleDrift.set(stored.id, { key, at: startedAt });
    }
  }

  private applyDriftTitle(stored: OutputStateTitle): void {
    const layer = this.output()?.layers.find(
      (row) => row.id === stored.id,
    );
    const current = layer?.payload.title?.live;
    const live: TitleLive = {
      a: current?.a ?? '',
      b: current?.b ?? '',
      source: current?.source ?? '',
      on: stored.liveOn,
    };
    const seq = (this.titleSeq.get(stored.id) ?? 0) + 1;
    this.titleSeq.set(stored.id, seq);
    this.shownTitles.set(stored.id, {
      onAir: [...stored.onAir],
      liveOn: stored.liveOn,
    });
    this.titleAir.set({
      kind: OVERLAY_TITLE_KIND,
      layerId: stored.id,
      onAir: [...stored.onAir],
      live,
      seq,
    });
  }
}

function titleAirKey(onAir: readonly string[], liveOn: boolean): string {
  return `${liveOn ? '1' : '0'}|${onAir.join('\n')}`;
}
