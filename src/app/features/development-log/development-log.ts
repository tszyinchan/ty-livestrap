import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { APP_RELEASES, releaseVersion } from '../../core/app-release';
import { LanguageService } from '../../core/i18n/language.service';
import { AppLang } from '../../core/i18n/language.util';

/** Public development log. The public shell owns the header and footer. */
@Component({
  selector: 'app-development-log',
  imports: [TranslocoDirective],
  templateUrl: './development-log.html',
  styleUrl: './development-log.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DevelopmentLog {
  private readonly documentTitle = inject(Title);
  private readonly transloco = inject(TranslocoService);
  private readonly language = inject(LanguageService);

  protected readonly notes = APP_RELEASES.map((note) => ({
    version: releaseVersion(note),
    versionDate: note.versionDate,
    changes: note.changes,
  }));

  protected readonly showEnglishNotice = computed(() => this.language.current() !== AppLang.En);

  constructor() {
    effect(() => {
      this.language.current();
      this.documentTitle.setTitle(this.transloco.translate('developmentLog.metaTitle'));
    });
  }
}