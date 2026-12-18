import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { LivestrapService } from '../../core/livestrap/livestrap.service';

/**
 * Guest try-out and the destination after GitHub / Google sign-in.
 * A returning user with packages is never given a second demo package.
 */
@Injectable({ providedIn: 'root' })
export class EntryFlow {
  private readonly auth = inject(AuthService);
  private readonly livestrap = inject(LivestrapService);
  private readonly router = inject(Router);

  readonly busy = signal(false);

  /** Anonymous session, then the existing package or a new demo package. */
  async tryInstantly(): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true);
    try {
      if (!(await this.auth.continueAsGuest())) return false;
      return await this.openWorkspace();
    } finally {
      this.busy.set(false);
    }
  }

  /**
   * No package: create the demo and open it. One package: open it.
   * More than one: the package list.
   */
  async openWorkspace(): Promise<boolean> {
    if (!this.auth.userId()) return false;
    const loaded = await this.livestrap.fetchAllPackages(true);
    if (!loaded) return false;
    const packages = this.livestrap.packages();
    if (packages.length === 1) {
      const only = packages[0];
      if (!only) return false;
      await this.router.navigate(['/panel', only.id]);
      return true;
    }
    if (packages.length > 1) {
      await this.router.navigateByUrl('/panel');
      return true;
    }
    const id = await this.livestrap.createDemoPackage();
    if (!id) return false;
    await this.router.navigate(['/panel', id]);
    return true;
  }
}
