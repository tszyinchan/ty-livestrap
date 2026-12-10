# LiveStrap

A broadcast-style Character Generator (CG) for OBS: lower thirds, subtitles, clock, weather, tickers and titles.
An operator edits in a web Panel, and OBS shows a transparent Browser Source overlay.

> Status: early development (Phase 1, project skeleton). Nothing here is usable yet.

LiveStrap is a personal-interest showcase project, not a commercial product.

## Planned features

- Panel for editing packages, elements and layers, with a fixed 1920x1080 Stage preview
- Transparent overlay route for OBS Browser Source (`/o/:token`)
- Realtime sync between Panel and overlay
- Custom Windows Vista/7 "Aero" glass UI, with no UI component library

## Tech stack

- Angular 22 (standalone components, signals, SCSS) and `@angular/cdk` for behavior only
- Supabase (Postgres, Auth, Realtime, Storage)
- Cloudflare Workers with static assets

## Development

Requirements: Node `^22.22.3`, `^24.15.0` or `>=26`, and npm.

```bash
npm install
npm start      # dev server at http://localhost:4200
npm run lint
npm run build
```

## Documentation

- [Project plan and decisions](docs/PROJECT-PLAN.md)

## License

[PolyForm Noncommercial License 1.0.0](LICENSE). Third-party assets are listed in [NOTICE](NOTICE).

Contact: hello@tychan.net
