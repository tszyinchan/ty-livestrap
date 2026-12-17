import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LegalPageId } from './legal-catalog';
import { LegalPage } from './legal-page';

/**
 * Public privacy page. The Google OAuth branding screen links here.
 * Terms live at /terms. This page sits inside AeroShell and paints over the
 * shell, like the landing page.
 */
@Component({
  selector: 'app-privacy',
  imports: [LegalPage],
  templateUrl: './privacy.html',
  styles: ':host { display: contents; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Privacy {
  protected readonly page = LegalPageId.Privacy;
}
