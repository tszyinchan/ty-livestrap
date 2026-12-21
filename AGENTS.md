# LiveStrap Agent Rules

## Additional rules (read on demand)

Read these files only when working on the matching scope:

| Scope | File |
|---|---|
| `src/app/core/livestrap/**`, `src/app/features/overlay/**`, `src/app/features/panel/**/*.ts`, `supabase/migrations/*livestrap*` | `docs/rules/livestrap.md` |
| `src/app/features/panel/**`, `src/app/core/livestrap/**/*.scss` | `docs/rules/panel-ui.md` |
| Recommending a commit, bumping versions, updating `APP_RELEASES`, or pushing | `docs/rules/release.md` |

## Language
- Chat replies to the owner: Traditional Chinese (繁體中文). Keep code, file paths, commands, error messages and technical terms in their original form.
- Everything in the repo is English: UI copy, code, comments, docs, rules, commit messages (except localized catalogs and legal translations).
- Never use em dashes (`—`) in generated text, including chat replies, UI copy, i18n catalogs, release notes, docs, comments, and commit messages. Use periods, commas, colons, parentheses, or separate sentences instead.

## Context
- You maintain **LiveStrap**, a broadcast-style Character Generator for OBS (Panel + transparent overlay). It is a solo-maintained, noncommercial portfolio project.
- `docs/PROJECT-PLAN.md` is the source of truth for decisions and the roadmap. Update it when decisions change. Ask before doing anything it does not cover.
- The Jaxfr repo (`C:\PC01_C_Files\Web Project\ty-web-app-v4`) is a **read-only** reference. Never write there. Write only inside this repo.
- First port CG code for parity; do not refactor during the move. Refactors and unit tests for pure util functions come after parity (Phase 8).

## Philosophy
Ask: "Does this protect against a real risk at our scale (data loss, silent bugs, future confusion), or does it only coordinate people or scale we do not have?"

Hold the line on:
- Type safety (no `any`), enums over magic numbers, consistent naming and file structure.
- Data integrity: soft deletes (`deleted_at`), RLS-safe queries, no silent error swallowing.
- Clear user-facing feedback on every async action.
- Guest limits enforced in the database, never only in the UI.

Do not introduce unless asked: layered service architecture (api/state/facade/repository), mandatory PR review, speculative optimizations, i18n frameworks, a custom REST layer over Supabase. Do not auto-scaffold `.spec.ts` files.

## TypeScript
- No `any`. Define interfaces or types, or use `unknown`.
- No magic numbers or strings for statuses and modes. Use shared enums.
- Strict mode stays on.

## Angular
- Standalone components, signals (`signal()`, `computed()`, `input()`), `inject()` instead of constructor injection, and the new control flow (`@if`, `@for`, `@switch`).
- `ChangeDetectionStrategy.OnPush` on every component. The app is zoneless.
- No direct DOM access (`document.getElementById`, `querySelector`, `element.style`). Use class bindings driven by signals. Use CDK or `ResizeObserver` wrappers where a real DOM API is required.
- Forms: template-driven (`[(ngModel)]`) for CRUD and nested arrays.
- Feature skeleton: `*.routes.ts`, `*.ts/.html/.scss` per component, one `*.service.ts`, `*.model.ts`. Put complex logic in `*.util.ts`.
- Code-split by route with `loadComponent`.

## Services and data (Supabase)
- One service per feature: Supabase calls, error and loading handling, and signal state together.
- Standard shape: a `loading` signal, data signals, and async CRUD methods.
- Filter soft-deleted rows with `.is('deleted_at', null)`. Never hard `DELETE`.
- Report every failure and success to the user through the notification service. Never swallow errors silently.
- Frontend config holds only the Project URL and the publishable key. Never commit secret or `service_role` keys, OAuth client secrets or database passwords.

## UI and styling
- No Angular Material and no Tailwind. `@angular/cdk` is for behavior only (dialog, focus trap, drag-drop). All visuals are our own (Aero design tokens, Phase 3).
- No `!important`. Raise specificity instead.
- No inline `style="..."` in templates. Put styles in component SCSS.
- The overlay route (`/o/:token`) has no shell, no auth guard, a transparent background, and must never load Aero CSS.
- No Microsoft assets (wallpapers, orbs, logos). Segoe UI only via a font-family stack.
- Demo content uses fictional channels and logos, never real broadcaster branding.

## Workflow
- Read large files (>150 lines) with offset/limit or search. Avoid repeated reads.
- Do not start persistent dev servers (`ng serve`, `npm start`) in the background. Ask the owner to run them in a visible terminal.
- Verification for routine edits: `npm run lint` and `npm run build`. Do not run browser tests unless the owner asks.
- `npm run lint` checks hold-the-line items (`no-explicit-any`, `no-console`, direct DOM access). Use a scoped `// eslint-disable-next-line <rule>` only for documented exceptions.
- Pin dependencies through `package-lock.json`. Use stable releases only (no RC or `next`).

## Git and versioning
- Commit only when the owner asks. Do not push unless the owner asks.
- When a finished batch should be committed, follow `docs/rules/release.md`. If the owner asks to commit and push, update the development log in that same ship.
- `APP_RELEASE` in `src/app/core/app-release.ts` is the only product version (`major`, `minor`, `patch`, `versionDate`). `package.json` and the root of `package-lock.json` must equal that triple. Do not write the version anywhere else.
- Commit messages are plain English imperative sentences (for example `Add project skeleton`). No `feat:` or `fix:` prefixes.
- Never commit secrets. `.env*`, `*.local.json` and `*.pem` are git-ignored.
