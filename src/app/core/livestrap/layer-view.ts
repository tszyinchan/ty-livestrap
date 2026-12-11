import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Breaking } from './breaking';
import { Clock } from './clock';
import { Logo } from './logo';
import { Subtitle } from './subtitle';
import { Ticker } from './ticker';
import { TitleElement } from './title';
import { Finance } from './finance';
import { Weather } from './weather';
import {
  DEFAULT_DURATION_MS,
  ElementType,
} from './livestrap.constants';
import { LayerPayload, Layout } from './livestrap.model';
import { subtitleLine, subtitlePresetOf, subtitleStyleOf, innerDurationMs } from './livestrap.util';

@Component({
  selector: 'app-layer-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Logo, Subtitle, Clock, Weather, Breaking, Ticker, TitleElement, Finance],
  template: `
    @switch (elementType()) {
      @case (Logo) {
        <app-logo
          [imageUrl]="payload().imageUrl"
          [layout]="layout()"
          [visible]="true"
          [outline]="outline()"
        />
      }
      @case (Clock) {
        <app-clock
          [payload]="payload()"
          [layout]="layout()"
          [outline]="outline()"
        />
      }
      @case (Weather) {
        <app-weather
          [payload]="payload()"
          [layout]="layout()"
          [outline]="outline()"
        />
      }
      @case (Finance) {
        <app-finance
          [payload]="payload()"
          [layout]="layout()"
          [visible]="visible()"
          [durationMs]="durationMs()"
          [outline]="outline()"
        />
      }
      @case (Breaking) {
        <app-breaking
          [payload]="payload()"
          [layout]="layout()"
          [visible]="visible()"
          [outline]="outline()"
        />
      }
      @case (Ticker) {
        <app-ticker
          [payload]="payload()"
          [layout]="layout()"
          [visible]="visible()"
          [durationMs]="durationMs()"
          [outline]="outline()"
        />
      }
      @case (Title) {
        <app-title [payload]="payload()" [outline]="outline()" />
      }
      @case (Subtitle) {
        <app-subtitle
          [text]="subtitleLine(payload())"
          [layout]="layout()"
          [durationMs]="innerDurationMs(payload())"
          [preset]="subtitlePresetOf(payload())"
          [style]="subtitleStyleOf(payload())"
        />
      }
    }
  `,
  styles: `
    :host {
      display: block;
      position: absolute;
      inset: 0;
      pointer-events: none;
      opacity: 1;
      filter: none;
      /* Opacity = Package Appear. Look Color/B&W is always cut (Layer content). */
      transition: opacity var(--ls-duration-ms, 400ms) ease;
    }

    :host.off {
      opacity: 0;
    }

    :host.mono {
      filter: grayscale(1);
    }
  `,
  host: {
    '[class.off]': '!visible()',
    '[class.mono]': 'mono()',
    '[style.--ls-duration-ms]': 'durationMs() + "ms"',
    '[style.z-index]': 'sortOrder()',
  },
})
export class LayerView {
  readonly Logo = ElementType.Logo;
  readonly Clock = ElementType.Clock;
  readonly Weather = ElementType.Weather;
  readonly Finance = ElementType.Finance;
  readonly Breaking = ElementType.Breaking;
  readonly Ticker = ElementType.Ticker;
  readonly Title = ElementType.Title;
  readonly Subtitle = ElementType.Subtitle;
  readonly subtitleLine = subtitleLine;
  readonly subtitlePresetOf = subtitlePresetOf;
  readonly subtitleStyleOf = subtitleStyleOf;
  readonly innerDurationMs = innerDurationMs;
  readonly elementType = input.required<ElementType>();
  readonly layout = input.required<Layout>();
  readonly payload = input.required<LayerPayload>();
  readonly visible = input(true);
  readonly durationMs = input(DEFAULT_DURATION_MS);
  readonly sortOrder = input(0);
  readonly mono = input(false);
  readonly outline = input(false);
}
