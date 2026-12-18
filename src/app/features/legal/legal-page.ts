import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { LanguageService } from '../../core/i18n/language.service';
import { LEGAL_UPDATED, LegalPageId, legalDocument } from './legal-catalog';
import { LegalRunKind } from './legal-document.model';

/** Body for /terms and /privacy. The public shell owns the header and footer. */
@Component({
  selector: 'app-legal-page',
  imports: [RouterLink],
  templateUrl: './legal-page.html',
  styleUrl: './privacy.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LegalPage {
  private readonly transloco = inject(TranslocoService);
  private readonly language = inject(LanguageService);

  readonly page = input.required<LegalPageId>();

  protected readonly pageId = LegalPageId;
  protected readonly runKind = LegalRunKind;
  protected readonly doc = computed(() => legalDocument(this.page(), this.language.current()));

  protected readonly updatedLine = computed(() => {
    this.language.current();
    return this.transloco.translate('legal.updated', { date: LEGAL_UPDATED });
  });

  protected mailto(address: string): string {
    return `mailto:${address}`;
  }
}
