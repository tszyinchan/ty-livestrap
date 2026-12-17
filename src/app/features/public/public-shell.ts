import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { APP_RELEASE } from '../../core/app-release';
import { AuthService } from '../../core/auth/auth.service';
import {
  LanguageSwitcher,
  LanguageSwitcherLook,
} from '../../ui/language-switcher/language-switcher';

/**
 * Header and footer for the landing page, Privacy, and Terms.
 * This shell stays mounted while those pages change.
 */
@Component({
  selector: 'app-public-shell',
  imports: [RouterLink, RouterOutlet, TranslocoDirective, LanguageSwitcher],
  templateUrl: './public-shell.html',
  styleUrl: './public-shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicShell {
  protected readonly auth = inject(AuthService);
  protected readonly release = APP_RELEASE;
  protected readonly versionLabel = `${APP_RELEASE.major}.${APP_RELEASE.minor}.${APP_RELEASE.patch}`;
  private readonly router = inject(Router);

  protected readonly switcherLook = LanguageSwitcherLook;

  protected async startAsGuest(): Promise<void> {
    if (await this.auth.continueAsGuest()) {
      await this.router.navigateByUrl('/panel');
    }
  }

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
  }
}
