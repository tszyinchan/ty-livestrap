/**
 * Version shown in the public footer.
 * `version` must match `package.json`. Bump both together.
 * `versionDate` is the date of that version, `YYYY-MM-DD`.
 * These stay in the bundle. They are not loaded from Supabase.
 */
export const APP_RELEASE = {
  version: '0.1.0',
  versionDate: '2026-12-10',
} as const;
