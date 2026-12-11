import { afterNextRender, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, NgZone, OnDestroy, signal, viewChild } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import {
  STAGE_REFERENCE_HEIGHT_PX,
  STAGE_REFERENCE_WIDTH_PX,
  PreviewBackdrop,
} from './livestrap.constants';
import { buildOverlayUrl } from './livestrap.util';

/**
 * Panel On air monitor: the real public overlay (`/o/:token`) in an iframe at
 * OBS size (1920×1080), scaled down. Same page, same viewport as the OBS
 * Browser Source, so layout matches what airs.
 */
@Component({
  selector: 'app-livestrap-output-frame',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './output-frame.html',
  styleUrl: './output-frame.scss',
  host: {
    '[class.wide]': 'wide()',
  },
})
export class OutputFrame implements OnDestroy {
  private sanitizer = inject(DomSanitizer);
  private zone = inject(NgZone);

  /** Package or Layer `public_token`. Empty = nothing on air yet. */
  readonly token = input('');
  readonly label = input('');
  readonly backdrop = input(PreviewBackdrop.Dim);
  /** Fill the parent width instead of the 176px Panel monitor. */
  readonly wide = input(false);

  readonly backdrops = PreviewBackdrop;
  readonly frameWidth = STAGE_REFERENCE_WIDTH_PX;
  readonly frameHeight = STAGE_REFERENCE_HEIGHT_PX;

  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
  readonly scale = signal(0);
  readonly frameTransform = computed(() => `scale(${this.scale()})`);

  readonly src = computed<SafeResourceUrl | null>(() => {
    const token = this.token();
    if (!token) return null;
    return this.sanitizer.bypassSecurityTrustResourceUrl(
      buildOverlayUrl(token, window.location),
    );
  });

  private observer: ResizeObserver | null = null;

  constructor() {
    afterNextRender(() => {
      this.observer = new ResizeObserver((entries) => {
        const width = entries[0]?.contentRect.width ?? 0;
        this.zone.run(() =>
          this.scale.set(width / STAGE_REFERENCE_WIDTH_PX),
        );
      });
      this.observer.observe(this.box().nativeElement);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
