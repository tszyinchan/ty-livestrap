import { NgStyle } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';
import {
  CUT_DURATION_MS,
  DEFAULT_DURATION_MS,
  SUBTITLE_FONT_LOAD_MS,
  SubtitlePreset,
  DEFAULT_SUBTITLE_LAYOUT,
} from './livestrap.constants';
import { Layout, SubtitleStyle } from './livestrap.model';
import {
  primaryFontFamily,
  subtitleLayoutToCss,
  subtitleTextParts,
} from './livestrap.util';

@Component({
  selector: 'app-subtitle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgStyle],
  templateUrl: './subtitle.html',
  styleUrl: './subtitle.scss',
})
export class Subtitle {
  readonly Show = SubtitlePreset.Show;
  readonly text = input('');
  readonly layout = input<Layout>({ ...DEFAULT_SUBTITLE_LAYOUT });
  readonly durationMs = input(DEFAULT_DURATION_MS);
  readonly preset = input(SubtitlePreset.News);
  readonly style = input<SubtitleStyle>();

  readonly incoming = signal('');
  readonly outgoing = signal('');
  readonly fading = signal(false);

  readonly effectiveStyle = computed<SubtitleStyle>(() => {
    const custom = this.style();
    if (custom) return custom;
    return { preset: this.preset() };
  });

  readonly css = computed(() =>
    subtitleLayoutToCss(this.layout(), this.effectiveStyle()),
  );
  /** OBS CEF drops `background-clip: text` when it arrives through a CSS variable. */
  readonly gradientOn = computed(
    () => this.effectiveStyle().gradientTo !== undefined,
  );
  readonly incomingParts = computed(() => subtitleTextParts(this.incoming()));
  readonly outgoingParts = computed(() => subtitleTextParts(this.outgoing()));

  private fadeId = 0;
  private swapGen = 0;

  constructor() {
    effect(() => {
      const next = this.text();
      const ms = this.durationMs();
      const prev = untracked(() => this.incoming());
      if (next === prev) return;
      const family = untracked(() => this.css()['--ls-sub-font-family']);
      const gen = ++this.swapGen;
      window.clearTimeout(this.fadeId);
      void this.swapText(gen, next, prev, ms, family);
    });
    inject(DestroyRef).onDestroy(() => window.clearTimeout(this.fadeId));
  }

  private async swapText(
    gen: number,
    next: string,
    prev: string,
    ms: number,
    family: string | undefined,
  ): Promise<void> {
    await this.ensureFont(family, next);
    if (gen !== this.swapGen) return;
    if (ms <= CUT_DURATION_MS) {
      this.outgoing.set('');
      this.incoming.set(next);
      this.fading.set(false);
      return;
    }
    this.outgoing.set(prev);
    this.incoming.set(next);
    this.fading.set(true);
    this.fadeId = window.setTimeout(() => {
      this.outgoing.set('');
      this.fading.set(false);
    }, ms);
  }

  private async ensureFont(
    family: string | undefined,
    sample: string,
  ): Promise<void> {
    const name = primaryFontFamily(family);
    if (!name || !sample || !document.fonts?.load) return;
    try {
      await Promise.race([
        document.fonts.load(`24px "${name}"`, sample),
        new Promise<void>((resolve) =>
          window.setTimeout(resolve, SUBTITLE_FONT_LOAD_MS),
        ),
      ]);
    } catch {
      return;
    }
  }
}
