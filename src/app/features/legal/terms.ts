import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';

const PAGE_TITLE = 'Terms - LiveStrap';

/**
 * Public terms page. The Google OAuth branding screen links here.
 * It sits inside AeroShell and paints over the shell, like the landing page.
 */
@Component({
  selector: 'app-terms',
  imports: [RouterLink],
  templateUrl: './terms.html',
  styleUrl: './privacy.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Terms {
  private readonly documentTitle = inject(Title);

  constructor() {
    this.documentTitle.setTitle(PAGE_TITLE);
  }
}
