import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  TemplateRef,
  computed,
  contentChildren,
  inject,
  input,
  isDevMode,
} from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { AppLang } from './language.util';

/**
 * One translated sentence with projected links in `{{slot}}` markers.
 * Word order stays in the translation. The template does not join fragments.
 */
@Component({
  selector: 'app-i18n-text',
  imports: [NgTemplateOutlet],
  templateUrl: './i18n-text.html',
  styleUrl: './i18n-text.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class I18nText {
  private readonly transloco = inject(TranslocoService);
  private readonly slots = contentChildren(I18nSlot);

  readonly messageKey = input.required<string>();
  readonly params = input<Readonly<Record<string, string | number>>>({});

  protected readonly parts = computed(() => {
    const lang = this.transloco.activeLang();
    const templates = new Map(this.slots().map((slot) => [slot.name(), slot.template]));
    return splitMessage(this.read(this.messageKey(), lang), this.params(), templates);
  });

  private read(key: string, lang: string): string {
    const value = lookup(this.transloco, lang, key);
    if (value !== undefined) return value;
    this.warn(key);
    if (lang !== AppLang.En) {
      const fallback = lookup(this.transloco, AppLang.En, key);
      if (fallback !== undefined) return fallback;
    }
    return key;
  }

  private warn(key: string): void {
    if (!isDevMode()) return;
    // Documented exception: a missing sentence is reported here, and only in development.
    // eslint-disable-next-line no-console
    console.warn(`Missing translation for '${key}'`);
  }
}

/** Marks an `ng-template` as the content for one `{{name}}` slot. */
@Directive({
  selector: 'ng-template[appI18nSlot]',
})
export class I18nSlot {
  readonly name = input.required<string>({ alias: 'appI18nSlot' });
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

interface MessagePart {
  readonly text?: string;
  readonly template?: TemplateRef<unknown>;
}

function splitMessage(
  raw: string,
  params: Readonly<Record<string, string | number>>,
  slots: ReadonlyMap<string, TemplateRef<unknown>>,
): readonly MessagePart[] {
  const parts: MessagePart[] = [];
  const pattern = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g;
  let last = 0;
  for (const match of raw.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) parts.push({ text: raw.slice(last, index) });
    const name = match[1] ?? '';
    const template = slots.get(name);
    if (template) {
      parts.push({ template });
    } else if (Object.prototype.hasOwnProperty.call(params, name)) {
      parts.push({ text: String(params[name]) });
    }
    last = index + match[0].length;
  }
  if (last < raw.length) parts.push({ text: raw.slice(last) });
  return parts;
}

function lookup(transloco: TranslocoService, lang: string, key: string): string | undefined {
  const value: unknown = transloco.getTranslation(lang)[key];
  return typeof value === 'string' ? value : undefined;
}
