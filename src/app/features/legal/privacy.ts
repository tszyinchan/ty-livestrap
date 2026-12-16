import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';

/**
 * Public privacy page. The Google OAuth branding screen links here.
 * Terms live at /terms. This page sits inside AeroShell and paints over the
 * shell, like the landing page.
 */
@Component({
  selector: 'app-privacy',
  imports: [RouterLink, TranslocoDirective],
  templateUrl: './privacy.html',
  styleUrl: './privacy.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Privacy {
  private readonly documentTitle = inject(Title);
  private readonly transloco = inject(TranslocoService);

  constructor() {
    effect(() => {
      this.transloco.activeLang();
      this.documentTitle.setTitle(this.transloco.translate('legal.privacyTitle'));
    });
  }
}
