import { NgStyle } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';
import { Logo } from './logo';
import {
  TitleCardModel,
  TitlePlace,
  TitlePlacedElement,
  defaultTitleStyles,
  titleCards,
  titlePlace,
} from './title.util';
import { CUT_DURATION_MS, LayoutUnit, TitleStyleKey } from './livestrap.constants';
import { LayerPayload } from './livestrap.model';
import {
  anchoredBoxCss,
  innerDurationMs,
  subtitleTextParts,
  textPaintToCss,
} from './livestrap.util';

type TitlePhase = 'in' | 'on' | 'out';

interface TitleHold extends TitleCardModel {
  phase: TitlePhase;
}

@Component({
  selector: 'app-title',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgStyle, Logo],
  templateUrl: './title.html',
  styleUrl: './title.scss',
})
export class TitleElement {
  readonly payload = input.required<LayerPayload>();
  readonly outline = input(false);

  readonly holds = signal<TitleHold[]>([]);
  readonly parts = subtitleTextParts;

  private readonly dropTimers = new Map<string, number>();

  constructor() {
    effect(() => {
      const payload = this.payload();
      untracked(() => this.sync(payload));
    });
    inject(DestroyRef).onDestroy(() => {
      for (const timer of this.dropTimers.values()) window.clearTimeout(timer);
      this.dropTimers.clear();
    });
  }

  cueMs(): string {
    return `${innerDurationMs(this.payload())}ms`;
  }

  elementCss(element: TitlePlacedElement): Record<string, string> {
    return anchoredBoxCss(
      {
        x: element.x,
        y: element.y,
        unit: LayoutUnit.Pixel,
        anchor: element.anchor,
        scale: 1,
        width: element.width,
      },
      { scaleAsTransform: false },
    );
  }

  paintCss(key: TitleStyleKey): Record<string, string> {
    const styles = this.payload().title?.styles ?? defaultTitleStyles();
    const style = styles[key];
    const font = style.fontSize != null && style.fontSize > 0 ? style.fontSize : 4.6;
    return {
      ...textPaintToCss(style),
      '--ls-sub-font': String(font),
    };
  }

  gradientOn(key: TitleStyleKey): boolean {
    return this.payload().title?.styles[key]?.gradientTo !== undefined;
  }

  placeOf(hold: TitleHold): TitlePlace {
    const styles = this.payload().title?.styles ?? defaultTitleStyles();
    return titlePlace(hold.elements, styles);
  }

  private sync(payload: LayerPayload): void {
    const ms = innerDurationMs(payload);
    const desired = payload.title ? titleCards(payload.title) : [];
    const desiredByKey = new Map(desired.map((card) => [card.key, card]));
    const current = this.holds();
    const next: TitleHold[] = [];
    const seen = new Set<string>();

    for (const hold of current) {
      const fresh = desiredByKey.get(hold.key);
      if (fresh) {
        this.cancelDrop(hold.key);
        const phase: TitlePhase = hold.phase === 'out' ? 'in' : hold.phase;
        next.push({ ...fresh, phase: ms <= CUT_DURATION_MS ? 'on' : phase });
        if (phase === 'in' && ms > CUT_DURATION_MS) this.scheduleIn(hold.key);
        seen.add(hold.key);
        continue;
      }
      if (hold.phase === 'out') {
        next.push(hold);
        continue;
      }
      if (ms <= CUT_DURATION_MS) {
        this.cancelDrop(hold.key);
        continue;
      }
      next.push({ ...hold, phase: 'out' });
      this.scheduleDrop(hold.key, ms);
    }

    for (const card of desired) {
      if (seen.has(card.key)) continue;
      const phase: TitlePhase = ms <= CUT_DURATION_MS ? 'on' : 'in';
      next.push({ ...card, phase });
      if (phase === 'in') this.scheduleIn(card.key);
    }

    this.holds.set(next);
  }

  private scheduleIn(key: string): void {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        this.holds.update((list) =>
          list.map((hold) =>
            hold.key === key && hold.phase === 'in' ? { ...hold, phase: 'on' } : hold,
          ),
        );
      });
    });
  }

  private scheduleDrop(key: string, ms: number): void {
    this.cancelDrop(key);
    const timer = window.setTimeout(() => {
      this.dropTimers.delete(key);
      this.holds.update((list) =>
        list.filter((hold) => !(hold.key === key && hold.phase === 'out')),
      );
    }, ms);
    this.dropTimers.set(key, timer);
  }

  private cancelDrop(key: string): void {
    const timer = this.dropTimers.get(key);
    if (timer === undefined) return;
    window.clearTimeout(timer);
    this.dropTimers.delete(key);
  }
}
