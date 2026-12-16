import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';

/**
 * Public terms page. The Google OAuth branding screen links here.
 * It sits inside AeroShell and paints over the shell, like the landing page.
 */
@Component({
  selector: 'app-terms',
  imports: [RouterLink, TranslocoDirective],
  templateUrl: './terms.html',
  styleUrl: './privacy.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Terms {
  private readonly documentTitle = inject(Title);
  private readonly transloco = inject(TranslocoService);

  constructor() {
    effect(() => {
      this.transloco.activeLang();
      this.documentTitle.setTitle(this.transloco.translate('legal.termsTitle'));
    });
  }
}
