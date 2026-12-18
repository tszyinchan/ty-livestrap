/** UI languages. English is the source and the fallback. */
export enum AppLang {
  En = 'en',
  ZhTw = 'zh-TW',
  ZhHk = 'zh-HK',
  ZhCn = 'zh-CN',
}

/** localStorage key. Not an account setting: there is no profile column for it. */
export const LANGUAGE_STORAGE_KEY = 'livestrap-language';

export interface LanguageOption {
  readonly id: AppLang;
  /** Endonym. These names stay the same in every UI language. */
  readonly label: string;
  /** Closed control on a narrow header. */
  readonly short: string;
}

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { id: AppLang.En, label: 'English', short: 'EN' },
  { id: AppLang.ZhTw, label: '繁體中文', short: '繁' },
  { id: AppLang.ZhHk, label: '粵語', short: '粵' },
  { id: AppLang.ZhCn, label: '简体中文', short: '简' },
];

const APP_LANGS: readonly AppLang[] = [
  AppLang.En,
  AppLang.ZhTw,
  AppLang.ZhHk,
  AppLang.ZhCn,
];

/** Browser tags are matched by these prefixes, longest-specific first. */
const BROWSER_PREFIXES: readonly { readonly prefix: string; readonly lang: AppLang }[] = [
  { prefix: 'zh-hk', lang: AppLang.ZhHk },
  { prefix: 'zh-tw', lang: AppLang.ZhTw },
  { prefix: 'zh-cn', lang: AppLang.ZhCn },
];

export function isAppLang(value: string | null | undefined): value is AppLang {
  return APP_LANGS.some((lang) => lang === value);
}

/** Saved choice, then the browser's primary language, then English. */
export function resolveInitialLang(): AppLang {
  const saved = readSavedLang();
  if (saved) return saved;
  return matchBrowserLang(primaryBrowserLanguage()) ?? AppLang.En;
}

export function readSavedLang(): AppLang | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isAppLang(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function matchBrowserLang(tag: string): AppLang | null {
  const value = tag.trim().toLowerCase();
  for (const item of BROWSER_PREFIXES) {
    if (value.startsWith(item.prefix)) return item.lang;
  }
  return null;
}

function primaryBrowserLanguage(): string {
  if (typeof navigator === 'undefined') return '';
  const list = navigator.languages;
  if (list && list.length > 0 && list[0]) return list[0];
  return navigator.language ?? '';
}
