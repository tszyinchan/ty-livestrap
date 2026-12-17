import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LegalPageId } from './legal-catalog';
import { LegalPage } from './legal-page';

/**
 * Public terms page. The Google OAuth branding screen links here.
 * It sits inside AeroShell and paints over the shell, like the landing page.
 */
@Component({
  selector: 'app-terms',
  imports: [LegalPage],
  templateUrl: './terms.html',
  styles: ':host { display: contents; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Terms {
  protected readonly page = LegalPageId.Terms;
}
