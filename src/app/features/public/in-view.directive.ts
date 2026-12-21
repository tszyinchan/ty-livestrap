import {
  afterNextRender,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  signal,
} from '@angular/core';

/** Fraction of the host that must be visible before motion starts. */
const IN_VIEW_THRESHOLD = 0.12;
/** Start a little before the host reaches the bottom edge. */
const IN_VIEW_ROOT_MARGIN = '0px 0px -10% 0px';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Marks a public-page host the first time it enters the viewport.
 * Prerendered HTML stays visible until the observer decides the host is
 * still below the fold. Reduced motion leaves the host unmarked.
 * IntersectionObserver is the DOM API; class bindings drive the motion.
 */
@Directive({
  selector: '[appInView]',
  standalone: true,
  host: {
    '[class.in-view-pending]': 'pending()',
    '[class.in-view-enter]': 'enter()',
    '[class.in-view-ready]': 'ready()',
  },
})
export class InView {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private observer: IntersectionObserver | null = null;
  private decided = false;

  protected readonly pending = signal(false);
  protected readonly enter = signal(false);
  protected readonly ready = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => this.observe());
    destroyRef.onDestroy(() => this.disconnect());
  }

  private observe(): void {
    if (typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return;

    this.observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        this.onEntry(entry.isIntersecting);
      },
      { threshold: IN_VIEW_THRESHOLD, rootMargin: IN_VIEW_ROOT_MARGIN },
    );
    this.observer.observe(this.host.nativeElement);
  }

  private onEntry(isIntersecting: boolean): void {
    if (!this.decided) {
      this.decided = true;
      if (isIntersecting) {
        this.ready.set(true);
        this.disconnect();
        return;
      }
      this.pending.set(true);
      return;
    }

    if (!isIntersecting) return;
    this.pending.set(false);
    this.enter.set(true);
    this.ready.set(true);
    this.disconnect();
  }

  private disconnect(): void {
    this.observer?.disconnect();
    this.observer = null;
  }
}
