import { Dialog } from '@angular/cdk/dialog';
import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { filter, firstValueFrom } from 'rxjs';
import { PanelEntryNotice } from '../../features/public/panel-entry-notice';
import { isAdminPath } from '../livestrap/livestrap.util';
import { PANEL_NARROW_ACK_KEY, PANEL_NARROW_MEDIA } from '../zone/zone';

/**
 * One check for every crossing into `/panel`. Acknowledgement lives in
 * localStorage so later visits in this browser skip the notice.
 */
@Injectable({ providedIn: 'root' })
export class PanelCrossing {
  private readonly dialog = inject(Dialog);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  private lastPublicUrl = '/';
  private asking = false;

  constructor() {
    if (!this.browser) return;
    this.rememberPublicUrl(this.router.url);
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((event) => this.rememberPublicUrl(event.urlAfterRedirects));
  }

  /** Previous Public URL, or the landing page after a direct Panel load. */
  backUrl(): string {
    return this.lastPublicUrl;
  }

  /**
   * True when Panel may open. On a narrow unacknowledged viewport this waits
   * for Continue anyway or Go back.
   */
  async allowPanelEntry(): Promise<boolean> {
    if (!this.browser) return true;
    if (!this.isNarrow() || this.isAcknowledged()) return true;
    if (this.asking) return false;
    this.asking = true;
    try {
      const allowed = await this.ask();
      if (allowed) this.acknowledge();
      return allowed;
    } finally {
      this.asking = false;
    }
  }

  private async ask(): Promise<boolean> {
    const ref = this.dialog.open<boolean, undefined, PanelEntryNotice>(PanelEntryNotice, {
      ariaLabel: this.transloco.translate('landing.panelNotice.title'),
      backdropClass: 'public-backdrop',
      panelClass: 'public-dialog-panel',
      autoFocus: 'first-tabbable',
      disableClose: true,
    });
    return (await firstValueFrom(ref.closed)) === true;
  }

  private isNarrow(): boolean {
    return window.matchMedia(PANEL_NARROW_MEDIA).matches;
  }

  private isAcknowledged(): boolean {
    try {
      return localStorage.getItem(PANEL_NARROW_ACK_KEY) === '1';
    } catch {
      return false;
    }
  }

  private acknowledge(): void {
    try {
      localStorage.setItem(PANEL_NARROW_ACK_KEY, '1');
    } catch {
      // The notice can still be dismissed for this visit if storage is blocked.
    }
  }

  private rememberPublicUrl(url: string): void {
    const path = url.split('?')[0]?.split('#')[0] ?? '/';
    if (isAdminPath(path) || path.startsWith('/o/') || path.startsWith('/dev/')) return;
    this.lastPublicUrl = url.split('#')[0] || '/';
  }
}
