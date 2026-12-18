import { AppLang } from '../../core/i18n/language.util';
import { privacyEn } from './content/privacy.en';
import { privacyZhHans } from './content/privacy.zh-Hans';
import { privacyZhHant } from './content/privacy.zh-Hant';
import { termsEn } from './content/terms.en';
import { termsZhHans } from './content/terms.zh-Hans';
import { termsZhHant } from './content/terms.zh-Hant';
import type { LegalDocument } from './legal-document.model';

export enum LegalPageId {
  Terms = 'terms',
  Privacy = 'privacy',
}

/** Date on Terms and Privacy, `YYYY-MM-DD`. The label is translated around this value. */
export const LEGAL_UPDATED = '2026-12-18';

/**
 * Three legal texts. zh-HK uses Traditional Chinese.
 * There is no Cantonese legal version.
 */
export function legalDocument(page: LegalPageId, lang: AppLang): LegalDocument {
  const simplified = lang === AppLang.ZhCn;
  const traditional = lang === AppLang.ZhTw || lang === AppLang.ZhHk;
  if (page === LegalPageId.Terms) {
    if (simplified) return termsZhHans;
    if (traditional) return termsZhHant;
    return termsEn;
  }
  if (simplified) return privacyZhHans;
  if (traditional) return privacyZhHant;
  return privacyEn;
}
