import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { LanguageService } from '../../core/i18n/language.service';
import { LanguageSwitcher } from '../../ui/language-switcher/language-switcher';
import { LegalPageId, legalDocument } from './legal-catalog';
import { LegalRunKind } from './legal-document.model';

/** Shared chrome and body for /terms and /privacy. Language changes in place. */
@Component({
  selector: 'app-legal-page',
  imports: [RouterLink, TranslocoDirective, LanguageSwitcher],
  templateUrl: './legal-page.html',
  styleUrl: './privacy.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LegalPage {
  private readonly documentTitle = inject(Title);
  private readonly transloco = inject(TranslocoService);
  private readonly language = inject(LanguageService);

  readonly page = input.required<LegalPageId>();

  protected readonly pageId = LegalPageId;
  protected readonly runKind = LegalRunKind;
  protected readonly doc = computed(() => legalDocument(this.page(), this.language.current()));

  constructor() {
    effect(() => {
      this.language.current();
      const key = this.page() === LegalPageId.Terms ? 'legal.termsTitle' : 'legal.privacyTitle';
      this.documentTitle.setTitle(this.transloco.translate(key));
    });
  }

  protected mailto(address: string): string {
    return `mailto:${address}`;
  }
}
