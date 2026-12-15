import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';

const PAGE_TITLE = 'Privacy and terms - LiveStrap';

/**
 * Public privacy and terms page. The Google OAuth branding screen links here.
 * It sits inside AeroShell and paints over the shell, like the landing page.
 */
@Component({
  selector: 'app-privacy',
  imports: [RouterLink],
  templateUrl: './privacy.html',
  styleUrl: './privacy.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Privacy {
  private readonly documentTitle = inject(Title);

  constructor() {
    this.documentTitle.setTitle(PAGE_TITLE);
  }
}
