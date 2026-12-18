# LiveStrap — Project Plan and Decisions

Handoff from a planning chat in the Jaxfr repo. Update this file as decisions change.

## 1. What this is
LiveStrap is a broadcast-style Character Generator (CG) for OBS: lower thirds, subtitles, clock, weather, tickers, titles. An operator edits in a web Panel; OBS shows a transparent Browser Source overlay. It is a personal-interest showcase for a portfolio, not a commercial product. It is a standalone product, copied from the CG feature of Jaxfr (my private toolbox app).

## 2. Identity
- Product name: LiveStrap. Repo: ty-livestrap (GitHub, private until license, README and RLS review are done).
- Production URL: https://livestrap.tychan.net. Main domain is tychan.net (email is iCloud+, MX must stay on Apple).
- Public contact: hello@tychan.net (used as Google OAuth support email).
- License: PolyForm Noncommercial 1.0.0 (official text, with "Required Notice: Copyright (c) 2026 <name>"). Third-party assets go in NOTICE.
- Language: English everywhere (UI, docs, comments, rules, commit messages).

## 3. Source to port (read-only)
Jaxfr root: C:\PC01_C_Files\Web Project\ty-web-app-v4
- src/app/core/domains/cg/ (model, service ~1660 lines, util ~2490 lines, element renderers, stage, program)
- src/app/apps/cg/ (OBS overlay)
- src/app/apps/jaxfr/features/cg/ (Panel, Layer desk, Title desk, queue, style editor, anchor grid, dialogs)
- supabase/sql/cg-*.sql (12 incremental files; consolidate, do not copy as-is)
- .cursor/rules/cg.mdc and cg-panel-ui.mdc (locked behavior; port as English rules)
- src/app/apps/jaxfr/features/cg/cg.regression.md (adapt to English)
- public/icons/cg-weather/ (Fluent Emoji 3D PNGs)
Total about 20k lines. Coupling to Jaxfr is small: RecordStatus, AuthService (user id), NotificationService, SupabaseService, confirm-dialog, copy-text util, HeaderService, unsaved-changes guard, SUBDOMAINS routing, FK to tyapp_user, launcher rows in cg-v1/v2.sql.
Rule: first port for parity, do NOT refactor during the move. Refactor big files and add unit tests for pure util functions only after parity (Phase 8).

## 4. Stack
- Angular 22 (latest stable was 22.3.3 on 2026-12-10), standalone components, signals, inject(), new control flow, SCSS.
- NO Angular Material. NO Tailwind. Keep @angular/cdk for behavior only (dialog, focus trap, drag-drop); all visuals are our own.
- @supabase/supabase-js latest (>= 2.105.0 required for passkeys; passkey API is experimental, wrap it in one thin auth service).
- Hosting: Cloudflare Workers with static assets (not Pages): wrangler.jsonc with assets.directory = dist/<app>/browser. Public files (`robots.txt`, `sitemap.xml`, favicon, prerendered HTML) are served as assets. Unknown app routes fall back to the client-rendered shell (`index.csr.html`). The Worker runs first so `/panel` and `/o/:token` never receive the prerendered homepage.
- Carry over conventions from Jaxfr: no any, enums not magic numbers, no !important, no inline styles, no direct DOM access, one service per feature with loading signal and NotificationService-style feedback, soft deletes and RLS-safe queries, no silent error swallowing, ESLint for no-explicit-any / no-console.
- Pin versions with the lockfile. Stable releases only (no RC/next).

## 5. Backend: shared public Supabase platform
- New Supabase project, independent from Jaxfr, named generically (<project name>, ref <project-ref>). It is meant to host future public products too. Jaxfr stays private and separate.
- Shared layer (prefix core_): invite_code (code, products text[], max_uses, uses_count, expires_at, note, revoked_at), product_access (user_id, product). Users live only in auth.users; display name in user_metadata. No custom profile table.
- Product layer (prefix livestrap_, see section 13): tables, RPCs, RLS, Storage bucket (livestrap-logo). Owner column is owner_id uuid default auth.uid() referencing auth.users. Keep the CG data model, token model and RPC set from Jaxfr cg.mdc, with tyapp_ prefixes removed consistently.
- Migrations live in this repo under supabase/migrations, files named core_* and livestrap_*. Move supabase/ to a separate backend repo only when product 2 appears.
- Consolidate Jaxfr's 12 incremental SQL files into one clean baseline. Test locally with `supabase start` (Docker) before pushing to the hosted project.

## 6. Auth and access (decided)
- No passwords, no SMTP at launch, no register form, no Edge Function for sign-up. (Email one-time code as a third sign-in option is built but off until SMTP exists; see section 15.)
- Providers: GitHub and Google OAuth (both configured; Google consent screen is In production, support email hello@tychan.net).
- Guests: Supabase anonymous sign-in, limited.
- Unlock: after signing in, user enters an invite code. RPC redeem_invite_code(code): security definer, rejects anonymous callers, atomic conditional update of uses_count, inserts product_access. Codes are long random (16+ chars). Add a failure counter and temporary lock. Add Turnstile for anonymous sign-in later.
- Passkeys (later, optional "Add a passkey" after first login): requires a confirmed non-anonymous user; Relying Party ID must be tychan.net and must never change after users enroll; max 10 origins; API is experimental.
- Guest limits are enforced in the database (RLS / triggers / RPC checks using is_anonymous and product_access), never only in the UI. Guest: element whitelist, no Finance, caps on packages / layers / text lines, no image upload (built-in assets only). Member (has product_access for cg): everything.
- Local dev and automated tests: a dev-only email+password login that exists only on the local Supabase stack, never in production.
- Verified in Phase 2 on the local stack: anonymous sign-in works with the Email provider disabled.
- Not building now: admin panel (create invite codes in the Supabase table editor), cross-subdomain SSO, shared UI package, profile table.

## 7. App structure and URLs
- One host. `/` landing + live demo, `/privacy`, `/terms`, `/development-log`, `/panel` (list), `/panel/:id`, `/panel/:id/layer/:layerId`, `/o/:token` (overlay). There is no separate login route: the entry dialog on `/` is where a visitor signs in, creates an account, or continues as a guest.
- Public pages `/`, `/terms`, `/privacy`, and `/development-log` are prerendered at build time (Angular SSG, `outputMode: static`). English is the indexed HTML. Runtime language switching stays in the browser; there are no language-specific URLs. `/panel`, `/o/:token`, and `/dev/kitchen-sink` stay client-rendered.
- Three styling zones. Public (`PublicShell`): landing, Terms, Privacy, development log, the sign-in dialog, and the Panel-entry notice. Light, minimal, mobile-first. Panel (`AeroShell`): `/panel` and every page under it, plus `/dev/kitchen-sink`. Existing Aero desktop-tool styling. Overlay: `/o/:token`, output only. Shared across zones: logo, brand blue `#1F6FE0`, font family, and focus/accessibility basics. Buttons, dialogs, inputs, spacing, radius, shadows, and colour tokens stay zone-scoped. Language switching, toasts, and confirm dialogs stay shared in logic; their appearance follows the zone they open from.
- The overlay is a separate lazy route: no shell, no auth guard, no UI styles, transparent background, runs inside OBS (CEF). It must never load Public or Aero CSS.
- Entering `/panel` or any `/panel/...` route from outside the Panel zone on a viewport of `max-width: 900px` shows a Public notice unless this browser already stored `livestrap-panel-narrow-acknowledged`. Continue anyway records that flag and opens the original Panel URL. Go back returns to the previous Public page, or to `/` after a direct Panel load, without signing out or deleting a guest or package. Moves inside the Panel zone, Public pages, and `/o/:token` never show the notice.
- Port the Panel behavior locked in Jaxfr cg.mdc without simplifying it: vocabulary (Package, Element, Layer, Panel, Output, Stage, On air, Pending, Direct, Studio mode), fixed 1920x1080 Stage scaled by ResizeObserver, On air = the real overlay in an iframe, shared wall-clock playback for Breaking and Ticker, content rev + 30s state poll + Realtime broadcast/Presence, publish-only-what-changed rules, token model (one /o/:token space).

## 8. UI: custom Aero only
- Windows Vista/7 glass look, one theme (no dark mode). Tone: Win7 blue (decided in Phase 3).
- Design tokens as CSS variables plus SCSS mixins (glass, gloss). Backdrop needs a colorful wallpaper/gradient or glass looks flat.
- Performance: use backdrop-filter only on chrome (title bars, side panels), never over the On air iframe, no nested blur; test on a weaker machine. Provide `@supports not (backdrop-filter)` and `prefers-reduced-transparency` solid fallbacks. Keep text contrast high.
- Build a kitchen-sink page first (button, segmented toggle, input, switch, dialog, toast, window panel, spinner) to lock the look and test blur performance, then port CG screens.
- Replace Material usage found in Jaxfr CG: mat-stroked/flat/icon buttons (~45) to one styled button; mat-button-toggle-group (~20) to a Segmented component; mat-icon (~25 icons) to inline SVG (e.g. Lucide); mat-form-field (1) to a native input; mat-spinner to CSS; MatDialog to CDK Dialog; MatSnackBar to our own toast service.
- No Microsoft assets (wallpapers, orbs, logos). Segoe UI only via a font-family stack, not bundled. Trim the Google Fonts list to what CG actually uses.
- Mobile: Panel is desktop-first. A narrow viewport sees the Panel-entry notice before the Panel opens.

## 9. Third-party data, content, abuse
- Finance uses Tencent qt.gtimg.cn (unofficial). Member-only or replace with mock/demo data. Open-Meteo (non-commercial terms) and Frankfurter are fine.
- Demo data must use fictional channels and logos, not real broadcaster branding (not CH36 / News SNG).
- Attribution in NOTICE: Fluent Emoji 3D (MIT), fonts (OFL).
- Abuse: upload limits and type checks (members only), pg_cron cleanup of stale anonymous data, auth rate limits, Realtime quota monitoring, keepalive to avoid free-tier pause after inactivity.
- Never commit secrets. The frontend only gets the Project URL and the publishable key. Never put secret / service_role keys, OAuth client secrets or DB passwords in the repo or in this file.

## 10. Roadmap
- [x] Phase 0: decisions (this file)
- [x] Repo created; Supabase project created; GitHub and Google OAuth configured
- [x] Phase 1: skeleton (Angular 22, ESLint, .gitignore, supabase init, English .cursor/rules, LICENSE, NOTICE, README draft, this plan)
- [x] Phase 2: backend baseline (core_* and livestrap_* migrations, RLS, RPCs, guest limits, redeem_invite_code, bucket), tested locally
- [x] Phase 3: Aero design tokens + kitchen-sink page + UI primitives
- [x] Phase 4: port CG code to English, restructure routes (4a–4f done; locked behavior is in `.cursor/rules/livestrap.mdc` and `panel-ui.mdc`; see section 15)
- [x] Phase 5: parity check (`docs/panel.regression.md`; the owner ran it, including a real OBS Browser Source)
- [ ] Phase 6: public readiness (code in section 16; deploy, DNS, and hosted checks are still the owner's)
- [x] Phase 7: English README and architecture notes. A portfolio GIF is still for the owner to record
- [ ] Phase 8 (optional): split large files, unit tests for pure util functions
- [ ] Later: retire CG from Jaxfr only after I have used LiveStrap for real (hide launcher tile first, back up, then remove)

## 11. Open items
- Done: Aero tone is Win7 blue.
- tychan.net DNS host (result of `nslookup -type=NS` and `-type=MX`) decides how livestrap.tychan.net reaches Cloudflare without touching iCloud mail.
- Done: anonymous sign-in works with Email provider disabled (verified locally in Phase 2). Re-check once on the hosted project in Phase 6.
- Confirm passkey RP ID tychan.net before the first enrollment.
- Quick name-collision search for "LiveStrap" (GitHub, npm, web).
- Decided: commit messages are plain English imperative sentences. Commit only when asked; push only when asked. Stay on 0.x.x until the public launch, then 1.0.0. `APP_RELEASE` in `src/app/core/app-release.ts` is the only product version (`major`, `minor`, `patch`, `versionDate` as `YYYY-MM-DD`). `package.json` and the root of `package-lock.json` must equal that triple (`npm run check:release`). Do not write the version anywhere else. `APP_RELEASES` in the same file is the public log (newest first); its first entry matches `APP_RELEASE`. The public page `/development-log` reads that list. Change sentences stay English. The page chrome follows the active language. When a finished batch should be committed, the reply suggests the commit message and the log lines, and waits (`.cursor/rules/release.mdc`). Do not store the version, the contact email, or footer copy in Supabase. Jaxfr's changelog table and deploy-lag check are not copied.
- Dates shown on the landing footer, Privacy, Terms, and Development log use `YYYY-MM-DD` in every language. The legal date is `LEGAL_UPDATED` in `src/app/features/legal/legal-catalog.ts`; the words around it are translated. Terms and Privacy on the site are the current text only. Do not keep older copies in the repo. Git history is the record.
- The landing page says Guest and Account output includes a LiveStrap watermark, and Invited does not. The overlay does not draw that mark yet.

## 12. Working agreement
- Jaxfr (C:\PC01_C_Files\Web Project\ty-web-app-v4) is read-only. Write only in ty-livestrap.
- Chat replies in Traditional Chinese; everything in the repo in English.
- Ask before anything not covered here.
## 13. Phase 2 decisions (backend baseline)
Migrations are in `supabase/migrations`: `core_baseline`, `livestrap_baseline`, `livestrap_guest_limits`, `livestrap_storage`.

- Naming: shared layer prefix `core_`; the product layer prefix is `livestrap_` (decided in Phase 2, replaces `cg_` from section 5). Tables `livestrap_package`, `livestrap_layer`, `livestrap_guest_limit`; functions `livestrap_*`; policies, indexes and triggers follow. snake_case everywhere. Product key in `core_product_access` and `core_invite_code.products` is `livestrap`. Storage bucket is `livestrap-logo`. Error messages from limits start with `LIVESTRAP_GUEST_LIMIT:`.
- Columns: primary keys are `id` and `seq_no` (the Jaxfr `tb_tyapp_cgpk_id` style is dropped). The overlay output JSON now uses `id` for a Layer, so `normalizeLayer` must change in Phase 4. Owner column is `owner_id` (was `user_id`), references `auth.users(id)`, defaults to `auth.uid()`, cascades on user delete. `livestrap_layer.package_id` also cascades. Soft delete stays the only client delete path (no DELETE grant).
- `core_redeem_invite_code(p_code)` returns jsonb `{ status }`: `redeemed`, `already_has_access`, `invalid` (`attemptsLeft`), `locked` (`retryAfterSeconds`). Expected outcomes are returned, not raised, so the failure counter is not rolled back. It raises only for no session or an anonymous session. Lock: 15 minutes after 5 consecutive failures. Table `core_redeem_attempt` holds the counter.
- Guest = signed-in user without `core_product_access` for `livestrap` (anonymous, or OAuth without a code). Limits are enforced by triggers. Current values: elements logo, clock, subtitle, title; 1 package; 4 layers per package; 10 text lines per layer (`lines`, `items`, `title.items`); `imageUrl` must be an app path (`/...`), no uploaded images.
- Guest limit values live in the table `livestrap_guest_limit` (keys `max_packages`, `max_layers_per_package`, `max_text_lines`, `element_types`). Edit them in the Supabase Table Editor. There is no custom admin panel. A missing row falls back to the strict default (fail closed). `livestrap_get_guest_limits()` returns the values so the UI can show messages without copying numbers.
- Storage `livestrap-logo`: public read; upload for members only; no update or delete policy. Upload path is not tied to the user.
- Not carried over from Jaxfr: `tyapp_cg_get_output_version_by_token` (legacy for stale OBS overlays), the one-off layout reset, launcher and feature-access rows.
- Fixed while consolidating: `set_title_air` lost its owner check in Jaxfr's last version (restored); `set_cue` with a null index would have nulled the whole payload (now stores a JSON null); `element_type`, token length and `updated_at` are now enforced in the database.
- Local config (`supabase/config.jsonc`): anonymous sign-ins enabled. Email provider is on locally only, so the dev users in `supabase/seed.sql` can sign in with a password. Seeds run only on `supabase db reset` against the local stack, never on the hosted project, which keeps the Email provider disabled.
- Local dev data (`supabase/seed.sql`): `dev-member@livestrap.test` (has livestrap access) and `dev-guest@livestrap.test` (no access), password `local-dev-only-123`, plus the invite code `LOCAL-DEV-INVITE-0001`. These are throwaway local values, not secrets.
- Verified on the real local stack (Docker, `supabase start`): all four migrations apply, `supabase db lint` is clean, and an end-to-end script (anonymous sign-in, guest limits, ownership, invite codes, overlay reads without a session, Storage) passed 32 of 32 through the real Auth, PostgREST and Storage services. Also verified: anonymous sign-in still works and email sign-up and login are rejected when the Email provider is disabled.
- Run locally: `npx supabase start` (needs Docker Desktop running), `npx supabase db reset` to reapply migrations and seed, `npx supabase stop` when done.

## 14. Phase 3 decisions (Aero UI)
- Tokens are CSS variables on `html.ls-zone-panel` in `src/app/ui/aero/_tokens.scss`; mixins (`glass`, `gloss`, `focus-ring`) in `_mixins.scss`. They sit on `<html>` so CDK dialogs, which render outside the app root, get them too, and only while the Panel zone is active.
- `AeroShell` (`ui/aero/aero-shell`) owns the global Aero CSS (`ViewEncapsulation.None`), the wallpaper and the Panel toast host. Panel screens and the kitchen-sink are its children. Public pages use `PublicShell`. `/o/:token` is outside both, so the overlay never loads Public or Aero CSS. The global `styles.scss` stays empty for this reason.
- Primitives in `src/app/ui/`: `appBtn` (button or link), `appInput` (native input), `app-segmented`, `app-switch`, `app-window`, `app-spinner`, `app-icon` (own minimal stroke icon set, no icon library), `ConfirmService` (CDK Dialog), `ToastHost`. `NotificationService` (`core/notification`) holds toasts: `showSuccess`, `showInfo`, `handleError`.
- Glass (`backdrop-filter`) is used only on window title bars. Toasts, dialogs and window bodies are solid. Fallbacks: `@supports not (backdrop-filter)` and `prefers-reduced-transparency` use a solid color.
- Dev page `/dev/kitchen-sink` shows every primitive and has a blur stress test (0 to 32 glass tiles over an optional animated backdrop). Remove or guard it before the public launch (Phase 6).
- Owner reviewed in the browser (Win7 blue approved; window title bar border fixed after review). Blur stress test left on `/dev/kitchen-sink` for optional checks on weaker hardware.

## 15. Phase 4 decisions (port)
- Naming: the `Cg` / `CG_` / `--cg-` / `cg-` prefixes are dropped (the whole app is the CG). Identifiers lose the prefix (`CgPackage` -> `Package`, `CG_TICKER_GAP_MAX` -> `TICKER_GAP_MAX`); CSS custom properties and classes use `ls-` (`--ls-sub-font`); storage keys, Realtime topics and the bucket use `livestrap-` (`livestrap-output:{token}`). Name collisions with DOM globals (for example `Element`) get a descriptive name instead. `CgService` is `LivestrapService`.
- Folders: domain code, services and element renderers live in `src/app/core/livestrap/` (file names `livestrap.*.ts` for the core pieces, plain names such as `title.util.ts` for the rest). `core/auth`, `core/supabase`, `core/notification`, `core/models`, `core/utils` hold shared pieces. Panel screens go in `features/panel/`, the overlay in `features/overlay/`.
- Porting tool: a scratch script (outside the repo) applies the renames to each Jaxfr file as it is copied; no hand-edit of copied logic beyond coupling (auth, Supabase, routes, i18n of labels).
- Database names in code: tables `livestrap_package` / `livestrap_layer`, columns `id`, `seq_no`, `owner_id`; RPCs `livestrap_*`.
- Overlay URL is `{origin}/o/{token}` (one host, no subdomain routing). Admin route helpers use `/panel`.
- UI language: the landing page, its header and footer, and the auth entry points use Transloco (`@jsverse/transloco` 8.4.1). English is the source. Languages are `en`, `zh-TW`, `zh-HK` (written Cantonese), and `zh-CN`. Files are `src/assets/i18n/<lang>.json`, bundled with dynamic `import()` (not fetched, and not stored in Supabase). The active language comes from `localStorage` key `livestrap-language`, then the browser language (`zh-HK`, `zh-TW`, `zh-CN` by prefix), then `en`. Missing keys fall back to English. There is no profile table and `user_metadata` only holds the display name, so this run does not persist the choice on the account. Panel labels use the same four catalogs under `panel.*`. Overlay output stays English. The first-run demo package writes Title and Subtitle sample lines in the active UI language. Terms and Privacy are English, Traditional Chinese, and Simplified Chinese; zh-HK shows the Traditional Chinese text. The bodies live in `src/app/features/legal/content`, not in the Transloco JSON. `npm run check:legal` checks that the three versions share sections, headings, and paragraph counts. English prevails. Switching language does not reload the Panel, so the open package, the selected layer, and unsaved edits stay. A copied layer’s name is written once in the active language; saved names are not rewritten. CJK font stacks, the CJK date formats (for example `y年M月d日`) and the HK stock names in the Finance catalog stay (functional data; Finance is decided in Phase 6).
- Auth flow: Guest (anonymous) works without registering. To register, a visitor links GitHub or Google (`linkIdentity`, same account, data kept). The invite code is entered after signing in, because `core_redeem_invite_code` rejects anonymous callers (this also stops code guessing on throwaway guest accounts). Passkeys stay later (need a confirmed non-anonymous user and a fixed Relying Party ID).
- Email one-time code (6 digits, no password): code path is built in `AuthService` (`sendEmailCode` / `verifyEmailCode`). It stays off on the hosted project until custom SMTP exists (Phase 6, for example Resend with a verified domain). Owner decision pending on whether to ship it in the public launch.
- Local OAuth: `supabase/config.jsonc` has GitHub and Google blocks (disabled by default). Enable after creating local OAuth apps (callback `http://127.0.0.1:54321/auth/v1/callback`) and filling `supabase/.env` (see `supabase/.env.example`). GitHub allows one callback URL per OAuth app, so local needs its own app.
- Frontend config: `src/environments/environment.ts` holds the local values (committed; Project URL and publishable key only). The Cloudflare build command overwrites it from the `SUPABASE_URL` and `SUPABASE_KEY` build variables (same approach as Jaxfr); no `fileReplacements`. The exact command is in the file's header comment.
- Lint: `no-unused-vars` ignores rest siblings (`const { id, ...rest } = row`). Style-only differences from Jaxfr (`readonly T[]`) were auto-fixed.
- Known leftovers, not refactored (Phase 8): `NgZone.run` calls inside `LivestrapService` (harmless in a zoneless app), 2300-line `livestrap.util.ts`.
- Renderers: the 15 element components (Stage, Program, OutputFrame, MixPreview, LayerView, Logo, Clock, Subtitle, TextBox, Title, Breaking, Ticker, Weather, Finance, NewsGlyphs) are ported flat into `core/livestrap/`. `CgTitle` is `TitleElement` (avoids Angular's `Title` service). `ChangeDetectionStrategy.OnPush` was added to each (they already use signal inputs and signal state); `standalone: true` dropped (default).
- Overlay (`features/overlay`): ported as is. It adds a class to `<html>` so its SCSS can make page and body transparent (documented DOM exception in the file). Verified in the build output: the overlay chunk contains no Aero CSS and the global stylesheet is empty. The old `mode-light/mode-dark` selector is replaced by a plain `color-scheme: light` on the overlay root (LiveStrap has one theme).
- Landing (`features/landing`): signed-out visitors see one hero button, Get started, which opens the entry dialog. That dialog offers Google and GitHub first, then a divider, then Continue as guest, with a note that guest packages stay in this browser on this device, plus the existing continue consent line. The sign-in dialog uses Public styling. The narrow-screen Panel notice is a separate crossing step, not a line inside that dialog. Email-code sign-in stays on the landing account section when it is enabled; the dialog hides it. The header Sign in button opens the same dialog. There is no header Try as guest button. Header and hero distinguish signed out, guest, and account: a guest sees Open Panel and no Sign out, because signing out would orphan the guest package; an account sees Open Panel and Sign out. On a narrow screen the hero notes that a computer is recommended. Continue as guest and a completed GitHub / Google sign-in skip the package list when the user has zero or one package: none creates a demo package (Title, Subtitle, Logo, sample copy in the active language) and opens `/panel/:id`; one opens that package; more than one goes to `/panel`. That routing runs only immediately after a fresh sign-in. Opening `/` while already signed in does not redirect, so `#account` stays reachable for invite-code redemption and guest link-account options. A returning guest with a package is never given a second demo. Ordinary New package still uses `beginNewDraft()`. Guest linking stays on `linkIdentity`. Guest (link GitHub / Google / email code; a checkbox switches to an existing account and signs the guest out after a confirm), registered without product (invite code form), registered with product. Registered users without the product have the same database limits as guests, so the page says so. The account block is three columns (Guest, Account, Invited). Guest and Account share the graphic limits and a LiveStrap watermark; Invited drops both. The footer stacks the logo, the version and its date, the section links, a built-by line, then About me and the email contact. Landing, Privacy, Terms, and Development log share one header and footer (`features/public`), so that bar stays mounted while those pages change. Those pages are not children of `AeroShell`. Section links use `anchorScrolling` and smooth scroll; Privacy, Terms, and Development log animate to the top of those pages. The footer version line and a Development log link open `/development-log`. The language control is the rightmost item in that header: a globe and a small down triangle, with no button chrome. The Panel keeps the labeled language button. `authGuard` on `/panel` lets any session through and sends visitors without one to `/`; it is loaded lazily so Supabase stays out of the initial bundle.
- Local email templates (`supabase/templates/`, confirmation, magic link, email change) print the 6-digit code (`{{ .Token }}`) and keep the confirm link. The hosted project does not send email yet.
- Local email templates (`supabase/templates/`, confirmation, magic link, email change) print the 6-digit code and keep the confirm link. The hosted project does not send email yet.
- `environment.emailSignIn` (optional, true only in the local file) shows the email-code option. Hosted builds omit it until SMTP exists (Phase 6).
- Panel (`features/panel`): `/panel` list and `/panel/:id` edit (Layer desk is a child route that renders in the Panel desk outlet). New package asks for a name on the list and saves before the Panel opens. `/panel/new` redirects to the list. Saving refuses a name that matches another of your active packages (case and surrounding spaces ignored). That check is in the app, not the database: a duplicate name does not affect the overlay, and existing duplicates stay. Material is replaced with Aero primitives (`appBtn`, `app-segmented`, `app-icon`, `appInput`, `ConfirmService`, CDK Dialog for the On air enlarge). Compact layer-card visibility switch stays local CSS (it was never Material). Unsaved-changes guard lives in `core/guards`. Demo copy uses fictional package names (not real broadcaster branding).
- Layer desk (`/panel/:id/layer/:layerId`, also under `/panel/new`): ported with the Title desk, news queue, text style editor and anchor grid. Shared desk chrome is `_desk-ui.scss`. Bold / italic / underline / strike stay independent toggles (Segmented is single-select). Component style budget error is 12 kB because that shared chrome is inlined into the desk components. A guest who uploads an image is told that upload needs a member account; the bucket policy is unchanged.
- Phase 5 script: `docs/panel.regression.md` (English, LiveStrap routes, fictional package names, local member account). Scene ids follow the Jaxfr script. The owner runs it, including OBS. Run notes go in `docs/regression-runs/` (gitignored).

## 16. Phase 6 decisions (public readiness)

- Finance stays member-only and keeps the Tencent quote feed plus Frankfurter rates. Guest element limits already exclude it. A failed quote keeps the last numbers. Replacing the feed is not planned.
- No Google Fonts stylesheet. Faces are named in the font stacks (Segoe UI via the family stack, plus the faces the operator picks for a layer). Nothing is bundled from Google.
- `/dev/kitchen-sink` loads only when `environment.devTools` is true. The local file sets it. The hosted build command does not, so that path redirects to `/`.
- Stale guests: `livestrap_cleanup_stale_guests` deletes anonymous `auth.users` whose last sign-in is older than 14 days. Packages cascade. The client cannot call it. The migration schedules it with `pg_cron` when that extension exists, daily at 04:15 UTC. Local Docker usually has no `pg_cron`; the function is still there.
- Keepalive: `workers/keepalive.js` serves the static build and, once a day, reads one row from `livestrap_guest_limit` so the hosted project does not pause. `SUPABASE_URL` and `SUPABASE_KEY` are Worker variables (publishable key only).
- Not done until the owner does them: `npx wrangler deploy`, DNS for `livestrap.tychan.net` without touching the tychan.net MX records, and enabling `pg_cron` on the hosted project before `supabase db push` (otherwise schedule the cleanup by hand). The Phase 5 regression, including OBS, is done.
- Turnstile stays off for this launch. `signInAnonymously` sends no captcha token. Turning captcha on in the Auth dashboard rejects every guest sign-in until the client is wired.
- Email one-time code stays off on the hosted project until SMTP exists. Whether to ship it at launch is still open.
- Development log is at `/development-log` (`features/development-log`). The page lists `APP_RELEASES`, newest first. The public footer links there from the version line and from the Development log nav label. Change sentences stay English; the title and version label follow the active language.
- Technical SEO: `public/robots.txt` allows the public pages and disallows `/panel`, `/o/`, and `/dev/`. `public/sitemap.xml` lists only `/`, `/terms`, `/privacy`, and `/development-log`. Public pages carry a unique English title, description, canonical URL on `https://livestrap.tychan.net`, Open Graph, and Twitter tags. The homepage includes SoftwareApplication JSON-LD. Favicon files are rasterized from `livestrap-icon.svg`. Panel and overlay responses send `noindex`. Overlay links still open for anyone who has the URL.
- Privacy is at `/privacy` and terms are at `/terms` (`features/legal`), linked from the landing footer and from each other. The body follows the active language: English, Traditional Chinese for zh-TW and zh-HK, and Simplified Chinese for zh-CN. English prevails if a translation differs. Switching language on the page does not reload it. The Google OAuth branding screen uses `https://livestrap.tychan.net/privacy` and `https://livestrap.tychan.net/terms`. Privacy describes accounts, packages, public logo files, and the overlay token. Terms limit the operator's liability for the free hosted service to the fullest extent the law allows. A later product gets its own pages.
