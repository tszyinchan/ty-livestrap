import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  PLATFORM_ID,
  effect,
  inject,
  untracked,
} from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { APP_RELEASE, releaseVersion } from '../../core/app-release';
import { AuthService } from '../../core/auth/auth.service';
import { ZoneService } from '../../core/zone/zone.service';
import {
  LanguageSwitcher,
  LanguageSwitcherLook,
} from '../../ui/language-switcher/language-switcher';
import { ToastHost, ToastLook } from '../../ui/toast/toast-host';
import { EntryDialog } from '../landing/entry-dialog';
import { EntryFlow } from '../landing/entry-flow';
import { PublicZone } from './public-zone';

/**
 * Header and footer for the landing page, Privacy, Terms, and Development log.
 * This shell stays mounted while those pages change.
 */
@Component({
  selector: 'app-public-shell',
  imports: [
    RouterLink,
    RouterOutlet,
    TranslocoDirective,
    LanguageSwitcher,
    ToastHost,
    PublicZone,
  ],
  templateUrl: './public-shell.html',
  styleUrl: './public-shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicShell implements OnDestroy {
  protected readonly auth = inject(AuthService);
  protected readonly release = APP_RELEASE;
  protected readonly versionLabel = releaseVersion(APP_RELEASE);
  private readonly entryDialog = inject(EntryDialog);
  private readonly entry = inject(EntryFlow);
  private readonly zone = inject(ZoneService);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly switcherLook = LanguageSwitcherLook;
  protected readonly toastLook = ToastLook;

  constructor() {
    this.zone.enterPublic();
    effect(() => {
      // Only a fresh GitHub / Google return sets this flag. Opening `/` while
      // already signed in must leave the landing page, including #account.
      if (!this.browser || !this.auth.ready() || !this.auth.isSignedIn()) return;
      if (!this.auth.takeAfterSignIn()) return;
      // A cancelled GitHub / Google link leaves the guest session in place.
      if (this.auth.isGuest()) return;
      untracked(() => void this.entry.openWorkspace());
    });
  }

  ngOnDestroy(): void {
    this.zone.leavePublic();
  }

  protected openEntry(): void {
    void this.entryDialog.open();
  }

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
  }
}
