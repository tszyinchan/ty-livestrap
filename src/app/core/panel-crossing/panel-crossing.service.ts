import { Dialog } from '@angular/cdk/dialog';
import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { filter, firstValueFrom } from 'rxjs';
import { PanelEntryNotice } from '../../features/public/panel-entry-notice';
import { isAdminPath } from '../livestrap/livestrap.util';
import { ZoneService } from '../zone/zone.service';
import {
  PANEL_NARROW_ACK_KEY,
  PANEL_NARROW_FLOW_KEY,
  PANEL_NARROW_MEDIA,
} from '../zone/zone';
import {
  PanelEntryNoticeData,
  PanelEntryNoticeResult,
  PanelNoticeContinue,
} from './panel-crossing.model';

/**
 * One check for every crossing from the Public zone toward the Panel.
 * Acknowledgement lives in localStorage. A same-flow skip lives in
 * sessionStorage so OAuth return does not ask twice.
 */
@Injectable({ providedIn: 'root' })
export class PanelCrossing {
  private readonly dialog = inject(Dialog);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly zone = inject(ZoneService);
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
   * True when a signed-out visitor may open the sign-in dialog.
   * On a narrow unacknowledged viewport this waits for Continue to sign in
   * or Go back. A later Panel entry in the same flow skips the notice.
   */
  async allowSignInCrossing(): Promise<boolean> {
    if (!this.browser) return true;
    this.clearFlowPass();
    if (!this.needsNotice()) return true;
    if (this.asking) return false;
    this.asking = true;
    try {
      const result = await this.ask(PanelNoticeContinue.SignIn);
      if (!result.continued) return false;
      if (result.remember) this.acknowledge();
      return true;
    } finally {
      this.asking = false;
    }
  }

  /**
   * Call when the visitor actually leaves the sign-in dialog toward the Panel
   * (guest entry or GitHub / Google). Closing the dialog without signing in
   * must not skip a later notice.
   */
  rememberSameFlow(): void {
    if (!this.browser) return;
    this.markFlowPass();
  }

  /** Drop the same-flow skip if sign-in did not leave the page. */
  forgetSameFlow(): void {
    if (!this.browser) return;
    this.clearFlowPass();
  }

  /**
   * True when Panel may open. Moves already inside the Panel zone skip this.
   * A same-flow skip after the sign-in notice also lets the Panel open.
   */
  async allowPanelEntry(): Promise<boolean> {
    if (!this.browser) return true;
    if (this.zone.isPanel()) return true;
    if (this.consumeFlowPass()) return true;
    if (!this.needsNotice()) return true;
    if (this.asking) return false;
    this.asking = true;
    try {
      const result = await this.ask(PanelNoticeContinue.EnterPanel);
      if (!result.continued) return false;
      if (result.remember) this.acknowledge();
      return true;
    } finally {
      this.asking = false;
    }
  }

  private needsNotice(): boolean {
    return this.isNarrow() && !this.isAcknowledged();
  }

  private async ask(continueKind: PanelNoticeContinue): Promise<PanelEntryNoticeResult> {
    const ref = this.dialog.open<PanelEntryNoticeResult, PanelEntryNoticeData, PanelEntryNotice>(
      PanelEntryNotice,
      {
        data: { continueKind },
        ariaLabel: this.transloco.translate('landing.panelNotice.title'),
        backdropClass: 'public-backdrop',
        panelClass: 'public-dialog-panel',
        autoFocus: 'first-tabbable',
        disableClose: true,
      },
    );
    const closed = await firstValueFrom(ref.closed);
    return closed ?? { continued: false, remember: false };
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

  private markFlowPass(): void {
    try {
      sessionStorage.setItem(PANEL_NARROW_FLOW_KEY, '1');
    } catch {
      // Same-flow skip is best-effort if storage is blocked.
    }
  }

  private consumeFlowPass(): boolean {
    try {
      const passed = sessionStorage.getItem(PANEL_NARROW_FLOW_KEY) === '1';
      if (passed) sessionStorage.removeItem(PANEL_NARROW_FLOW_KEY);
      return passed;
    } catch {
      return false;
    }
  }

  private clearFlowPass(): void {
    try {
      sessionStorage.removeItem(PANEL_NARROW_FLOW_KEY);
    } catch {
      // Ignore blocked storage.
    }
  }

  private rememberPublicUrl(url: string): void {
    const path = url.split('?')[0]?.split('#')[0] ?? '/';
    if (isAdminPath(path) || path.startsWith('/o/') || path.startsWith('/dev/')) return;
    this.lastPublicUrl = url.split('#')[0] || '/';
  }
}
