import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { PANEL_ZONE_CLASS, PUBLIC_ZONE_CLASS } from './zone';

/**
 * Marks `<html>` with the active styling zone so leftover shell CSS cannot
 * paint another zone. Overlay uses its own `ls-overlay-on` class instead.
 */
@Injectable({ providedIn: 'root' })
export class ZoneService {
  private readonly document = inject(DOCUMENT);

  enterPublic(): void {
    this.document.documentElement.classList.add(PUBLIC_ZONE_CLASS);
    this.document.documentElement.classList.remove(PANEL_ZONE_CLASS);
  }

  leavePublic(): void {
    this.document.documentElement.classList.remove(PUBLIC_ZONE_CLASS);
  }

  enterPanel(): void {
    this.document.documentElement.classList.add(PANEL_ZONE_CLASS);
    this.document.documentElement.classList.remove(PUBLIC_ZONE_CLASS);
  }

  leavePanel(): void {
    this.document.documentElement.classList.remove(PANEL_ZONE_CLASS);
  }

  isPublic(): boolean {
    return this.document.documentElement.classList.contains(PUBLIC_ZONE_CLASS);
  }

  isPanel(): boolean {
    return this.document.documentElement.classList.contains(PANEL_ZONE_CLASS);
  }
}
