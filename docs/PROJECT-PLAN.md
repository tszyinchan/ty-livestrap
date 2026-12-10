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
- Hosting: Cloudflare Workers with static assets (not Pages): wrangler.jsonc with assets.directory = dist/<app>/browser and not_found_handling = "single-page-application".
- Carry over conventions from Jaxfr: no any, enums not magic numbers, no !important, no inline styles, no direct DOM access, one service per feature with loading signal and NotificationService-style feedback, soft deletes and RLS-safe queries, no silent error swallowing, ESLint for no-explicit-any / no-console.
- Pin versions with the lockfile. Stable releases only (no RC/next).

## 5. Backend: shared public Supabase platform
- New Supabase project, independent from Jaxfr, named generically (<project name>, ref <project-ref>). It is meant to host future public products too. Jaxfr stays private and separate.
- Shared layer (prefix core_): invite_code (code, products text[], max_uses, uses_count, expires_at, note, revoked_at), product_access (user_id, product). Users live only in auth.users; display name in user_metadata. No custom profile table.
- Product layer (prefix cg_): tables, RPCs, RLS, Storage bucket (cg-logo). Owner column is owner_id uuid default auth.uid() referencing auth.users. Keep the CG data model, token model and RPC set from Jaxfr cg.mdc, with tyapp_ prefixes removed consistently.
- Migrations live in this repo under supabase/migrations, files named core_* and cg_*. Move supabase/ to a separate backend repo only when product 2 appears.
- Consolidate Jaxfr's 12 incremental SQL files into one clean baseline. Test locally with `supabase start` (Docker) before pushing to the hosted project.

## 6. Auth and access (decided)
- No passwords, no email login, no SMTP, no register form, no Edge Function for sign-up.
- Providers: GitHub and Google OAuth (both configured; Google consent screen is In production, support email hello@tychan.net).
- Guests: Supabase anonymous sign-in, limited.
- Unlock: after signing in, user enters an invite code. RPC redeem_invite_code(code): security definer, rejects anonymous callers, atomic conditional update of uses_count, inserts product_access. Codes are long random (16+ chars). Add a failure counter and temporary lock. Add Turnstile for anonymous sign-in later.
- Passkeys (later, optional "Add a passkey" after first login): requires a confirmed non-anonymous user; Relying Party ID must be tychan.net and must never change after users enroll; max 10 origins; API is experimental.
- Guest limits are enforced in the database (RLS / triggers / RPC checks using is_anonymous and product_access), never only in the UI. Guest: element whitelist, no Finance, caps on packages / layers / text lines, no image upload (built-in assets only). Member (has product_access for cg): everything.
- Local dev and automated tests: a dev-only email+password login that exists only on the local Supabase stack, never in production.
- Open to verify in Phase 2: anonymous sign-in must keep working with the provider settings used (Email provider disabled).
- Not building now: admin panel (create invite codes in the Supabase table editor), cross-subdomain SSO, shared UI package, profile table.

## 7. App structure and URLs
- One host. `/` landing + live demo, `/panel` (list), `/panel/:id`, `/panel/:id/layer/:layerId`, `/o/:token` (overlay).
- The overlay is a separate lazy route: no shell, no auth guard, no UI styles, transparent background, runs inside OBS (CEF). It must never load Aero CSS.
- Port the Panel behavior locked in Jaxfr cg.mdc without simplifying it: vocabulary (Package, Element, Layer, Panel, Output, Stage, On air, Pending, Direct, Studio mode), fixed 1920x1080 Stage scaled by ResizeObserver, On air = the real overlay in an iframe, shared wall-clock playback for Breaking and Ticker, content rev + 30s state poll + Realtime broadcast/Presence, publish-only-what-changed rules, token model (one /o/:token space).

## 8. UI: custom Aero only
- Windows Vista/7 glass look, one theme (no dark mode). Tone TBD (Vista teal vs Win7 blue).
- Design tokens as CSS variables plus SCSS mixins (glass, gloss). Backdrop needs a colorful wallpaper/gradient or glass looks flat.
- Performance: use backdrop-filter only on chrome (title bars, side panels), never over the On air iframe, no nested blur; test on a weaker machine. Provide `@supports not (backdrop-filter)` and `prefers-reduced-transparency` solid fallbacks. Keep text contrast high.
- Build a kitchen-sink page first (button, segmented toggle, input, switch, dialog, toast, window panel, spinner) to lock the look and test blur performance, then port CG screens.
- Replace Material usage found in Jaxfr CG: mat-stroked/flat/icon buttons (~45) to one styled button; mat-button-toggle-group (~20) to a Segmented component; mat-icon (~25 icons) to inline SVG (e.g. Lucide); mat-form-field (1) to a native input; mat-spinner to CSS; MatDialog to CDK Dialog; MatSnackBar to our own toast service.
- No Microsoft assets (wallpapers, orbs, logos). Segoe UI only via a font-family stack, not bundled. Trim the Google Fonts list to what CG actually uses.
- Mobile: Panel is desktop-first; provide a demo video/GIF as the mobile fallback.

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
- [ ] Phase 2: backend baseline (core_* and cg_* migrations, RLS, RPCs, guest limits, redeem_invite_code, bucket), tested locally
- [ ] Phase 3: Aero design tokens + kitchen-sink page + UI primitives
- [ ] Phase 4: port CG code to English, restructure routes
- [ ] Phase 5: parity check (adapt cg.regression.md) including a real OBS Browser Source test
- [ ] Phase 6: public readiness (limits, cleanup, Turnstile, demo content, Finance decision, fonts, landing page, deploy to Cloudflare, keepalive)
- [ ] Phase 7: portfolio integration (English README, GIF/video, architecture notes)
- [ ] Phase 8 (optional): split large files, unit tests for pure util functions
- [ ] Later: retire CG from Jaxfr only after I have used LiveStrap for real (hide launcher tile first, back up, then remove)

## 11. Open items
- Aero tone (Vista teal vs Win7 blue).
- tychan.net DNS host (result of `nslookup -type=NS` and `-type=MX`) decides how livestrap.tychan.net reaches Cloudflare without touching iCloud mail.
- Confirm anonymous sign-in works with Email provider disabled.
- Confirm passkey RP ID tychan.net before the first enrollment.
- Quick name-collision search for "LiveStrap" (GitHub, npm, web).
- Decided: commit messages are plain English imperative sentences; semver starting at 0.1.0 (`package.json` is the source of truth). Commit only when asked.

## 12. Working agreement
- Jaxfr (C:\PC01_C_Files\Web Project\ty-web-app-v4) is read-only. Write only in ty-livestrap.
- Chat replies in Traditional Chinese; everything in the repo in English.
- Ask before anything not covered here.