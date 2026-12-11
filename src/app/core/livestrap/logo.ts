import { NgStyle } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { DEFAULT_LOGO_LAYOUT } from './livestrap.constants';
import { Layout } from './livestrap.model';
import { logoLayoutToCss } from './livestrap.util';

@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgStyle],
  templateUrl: './logo.html',
  styleUrl: './logo.scss',
})
export class Logo {
  readonly imageUrl = input('');
  readonly layout = input<Layout>({ ...DEFAULT_LOGO_LAYOUT });
  readonly visible = input(true);
  /** Desk-only placement guide — not written to OBS. */
  readonly outline = input(false);

  readonly css = computed(() => logoLayoutToCss(this.layout()));
  readonly hasFixedWidth = computed(
    () => this.layout().width != null && Number.isFinite(this.layout().width),
  );

  /** Image pixel width, known after load. */
  private readonly naturalWidth = signal(0);

  /** Without a stored width the Logo shows at its natural size on the 1920 Stage. */
  readonly imgWidth = computed(() => {
    if (this.hasFixedWidth()) return null;
    return `${this.naturalWidth()}px`;
  });

  onImageLoad(event: Event): void {
    const img = event.target;
    if (img instanceof HTMLImageElement) {
      this.naturalWidth.set(img.naturalWidth);
    }
  }
}
