import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoDirective } from '@jsverse/transloco';

/** Layers in the local preview. Not stored and not sent anywhere. */
enum DemoLayerId {
  Lower = 'lower',
  Ticker = 'ticker',
  Logo = 'logo',
  Subtitles = 'subtitles',
}

/** Lower-third colours in the local preview. */
enum StrapColor {
  Blue = 'blue',
  Black = 'black',
  Red = 'red',
}

interface DemoLayer {
  id: DemoLayerId;
  labelKey: string;
  on: boolean;
  /** Invite-only in the real panel. The preview still lets the visitor toggle it. */
  invite?: boolean;
}

interface ColorSwatch {
  id: StrapColor;
  labelKey: string;
}

/**
 * Local preview of a package output. No login, no save, no network.
 * Cue replays the lower-third slide. Motion stops when the visitor asks for less motion.
 */
@Component({
  selector: 'app-landing-demo',
  imports: [FormsModule, TranslocoDirective],
  templateUrl: './landing-demo.html',
  styleUrl: './landing-demo.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingDemo {
  private readonly destroyRef = inject(DestroyRef);
  private cueTimer = 0;

  protected readonly DemoLayerId = DemoLayerId;
  protected readonly StrapColor = StrapColor;

  protected readonly personName = signal('Jane Doe');
  protected readonly personTitle = signal('Host');
  protected readonly color = signal(StrapColor.Blue);
  protected readonly sliding = signal(false);

  protected readonly layers = signal<readonly DemoLayer[]>([
    { id: DemoLayerId.Lower, labelKey: 'common.lowerThird', on: true },
    { id: DemoLayerId.Ticker, labelKey: 'common.ticker', on: true, invite: true },
    { id: DemoLayerId.Logo, labelKey: 'common.logo', on: true },
    { id: DemoLayerId.Subtitles, labelKey: 'common.subtitles', on: true },
  ]);

  protected readonly swatches: readonly ColorSwatch[] = [
    { id: StrapColor.Blue, labelKey: 'landing.demo.blue' },
    { id: StrapColor.Black, labelKey: 'landing.demo.black' },
    { id: StrapColor.Red, labelKey: 'landing.demo.red' },
  ];

  protected readonly layerOn = computed(() => {
    const flags: Record<DemoLayerId, boolean> = {
      [DemoLayerId.Lower]: false,
      [DemoLayerId.Ticker]: false,
      [DemoLayerId.Logo]: false,
      [DemoLayerId.Subtitles]: false,
    };
    for (const layer of this.layers()) flags[layer.id] = layer.on;
    return flags;
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (typeof window !== 'undefined') window.clearTimeout(this.cueTimer);
    });
  }

  protected toggle(id: DemoLayerId): void {
    this.layers.update((rows) =>
      rows.map((row) => (row.id === id ? { ...row, on: !row.on } : row)),
    );
  }

  protected setColor(id: StrapColor): void {
    this.color.set(id);
  }

  /** Restart the slide. Removing the class for a frame lets the animation play again. */
  protected cue(): void {
    window.clearTimeout(this.cueTimer);
    this.sliding.set(false);
    this.cueTimer = window.setTimeout(() => this.sliding.set(true), 30);
  }
}
