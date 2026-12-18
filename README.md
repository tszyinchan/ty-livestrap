# LiveStrap

A broadcast-style character generator for OBS. An operator builds a package in the Panel. OBS shows it through a transparent Browser Source.

LiveStrap is a personal, noncommercial portfolio project.

## Routes

| URL | What it is |
|---|---|
| `/` | Landing. Try as a guest, or sign in |
| `/privacy` | Privacy |
| `/terms` | Terms |
| `/development-log` | Public development log (version notes) |
| `/account` | Account. Link a guest, redeem an invite code, sign out, or give up a guest |
| `/panel` | Package list |
| `/panel/new`, `/panel/:id` | Panel. Preview, Take, and the live On air iframe |
| `/panel/:id/layer/:layerId` | Layer desk, inside the Panel |
| `/o/:token` | Overlay for OBS. No sign-in, no chrome, transparent page |

On air in the Panel is that same overlay, scaled down from 1920×1080. The database is the source of truth. The Panel publishes a Realtime broadcast. The overlay also polls a small state RPC every 30 seconds.

## Stack

- Angular 22 (standalone components, signals, zoneless, SCSS)
- `@angular/cdk` for dialog, focus, and drag-and-drop. No Angular Material and no Tailwind
- Aero, a Win7-style glass theme, on Panel routes only
- Supabase (Postgres, Auth, Realtime, Storage bucket `livestrap-logo`)
- Cloudflare Workers with static assets (`wrangler.jsonc`)

Guest limits (elements, package count, layer count, text length, no image upload) are enforced in the database. A member is a signed-in user with `core_product_access` for `livestrap`.

## Local development

Requirements: Node `^22.22.3`, `^24.15.0` or `>=26`, npm, and Docker Desktop for the local Supabase stack.

```bash
npm install
npx supabase start
npm start
```

The app is at http://localhost:4200. Local Auth is at http://127.0.0.1:54321. Mail catcher for email codes is at http://127.0.0.1:54324.

Seeded local accounts (password `local-dev-only-123`, not a production secret):

- `dev-member@livestrap.test` has product access
- `dev-guest@livestrap.test` does not
- Invite code `LOCAL-DEV-INVITE-0001`

The landing page can also start an anonymous guest. Image upload and Finance need a member.

```bash
npm run lint
npm run build
npx supabase db reset   # reapplies migrations and seed; wipes the local database
npx supabase stop
```

`/dev/kitchen-sink` is on only when `environment.devTools` is set. The hosted build does not set it.

## Deploy

`npm run build`, then `npx wrangler deploy`. The production build prerenders `/`, `/terms`, `/privacy`, and `/development-log`. The Worker serves those files, plus `robots.txt`, `sitemap.xml`, and the favicon, from `dist/ty-livestrap/browser`. Panel and overlay routes fall back to the client-rendered shell. A daily cron pings Supabase so a quiet project does not pause. Set Worker variables `SUPABASE_URL` and `SUPABASE_KEY` to the project URL and the publishable key. Never put a secret or `service_role` key in the repo or in those variables.

The hosted build overwrites `src/environments/environment.ts` from `SUPABASE_URL` and `SUPABASE_KEY`. The command is in that file's header.

## Still for a real launch

These need you, not another code pass:

- Point `livestrap.tychan.net` at Cloudflare without changing the tychan.net MX records
- Create the Cloudflare Worker variables above, and enable `pg_cron` on the hosted project before `supabase db push` if you want the 14-day guest cleanup to schedule itself
- Leave Auth captcha off. The client does not send a Turnstile token yet
- Record a short GIF for the portfolio page

## Documentation

- [Project plan and decisions](docs/PROJECT-PLAN.md)
- [Panel regression script](docs/panel.regression.md)

## License

[PolyForm Noncommercial License 1.0.0](LICENSE). Third-party assets are listed in [NOTICE](NOTICE).

Contact: hello@tychan.net
