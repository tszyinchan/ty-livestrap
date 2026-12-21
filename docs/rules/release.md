# Release prompt

`APP_RELEASE` in `src/app/core/app-release.ts` is the only product version: `major`, `minor`, `patch`, and `versionDate` (`YYYY-MM-DD`). Do not store that version in a second constant, in UI copy, or in Supabase. `package.json` and the root of `package-lock.json` must equal `${major}.${minor}.${patch}`. `APP_RELEASES[0]` must be the same version and date. `npm run check:release` fails when they differ.

`APP_RELEASES` is the public log, newest first. Each entry is `major`, `minor`, `patch`, `versionDate`, and `changes` (short English sentences for a reader of the site). Older entries stay as published.

Commit only when the owner asks. Do not push unless the owner asks.

When the owner asks to commit and push, treat that as acceptance of the version and log for this batch. If the batch bumps, update `APP_RELEASE`, `APP_RELEASES`, `package.json`, and the root of `package-lock.json` before the commit. If the batch does not bump, leave those files unchanged. Then commit and push. Do not wait for a second confirmation of the log lines.

When a finished code batch should be committed and the owner has not asked to commit and push, ask in Traditional Chinese and include all of this. Do not edit `APP_RELEASE` or `APP_RELEASES` until the owner accepts that suggestion, unless they already asked to commit and push:

1. **Commit message** — one English imperative sentence. No `feat:` or `fix:` prefix. This is the GitHub commit message.
2. **Log** — the `changes` lines to put in `APP_RELEASES`, plus the `major` / `minor` / `patch` / `versionDate` if this batch bumps. A new feature, page, or route is a minor bump and patch goes to 0. A bug fix, style, refactor, or copy change is a patch. Stay on 0.x.x until the public launch, then 1.0.0. If this batch does not bump, say that `APP_RELEASES` stays unchanged.
3. **Choice** — commit and push now, or leave the tree dirty.

`versionDate` for a bump is that version's day, `YYYY-MM-DD`.
