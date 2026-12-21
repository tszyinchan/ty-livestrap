# LiveStrap behavior

The product name is LiveStrap. These words stay, in code, UI, and the database. Do not rename them to Overlay, Graphics, GFX, Board, or Item. A new element adds a key under `payload` jsonb. Do not add a parallel table or a second token scheme. Panel layout is in `docs/rules/panel-ui.md`.

| Surface | Name |
|---|---|
| Routes | `/panel`, `/panel/:id`, `/panel/:id/layer/:layerId`. `/panel/new` redirects to the list |
| Overlay | `/o/:token` on the same host. No shell, no auth, no Aero CSS |
| Code | `src/app/core/livestrap/`, `src/app/features/panel/`, `src/app/features/overlay/` |

## UI words

| Word | Means |
|---|---|
| Package | One look used together |
| Element | A kind in `ELEMENT_CATALOG` |
| Layer | One instance inside a Package |
| Panel | The operator page for one Package |
| Output | The OBS URL. Package output is the default. Layer output draws one layer |
| Stage | The 16:9 canvas (tiles, Preview, On air, overlay) |
| On air | What OBS has |
| Pending | The unsaved mix. Studio only. Take promotes it |
| Direct | Edits go to Program. Both monitors stay. Take is disabled. Mix auto-saves |
| Studio | Preview, then Take to Program |

Channel / Source stay on `role`. Clock is not Timer. Overlay is the public page, not a product noun. No page-transition animations. Playback fades (Appear, cue) may animate. UI copy is sentence case. Studio mode is not the Alpha / Dim backdrop.

## Tables

`livestrap_package`: `id`, `seq_no`, `owner_id` → `auth.users` (cascade), `name`, `role` (`channel` \| `source`), `public_token`, `duration_ms` (`0` = cut, default `400`), `look` (`color` \| `mono`), `status`, `created_at`, `updated_at`, `deleted_at`.

`livestrap_layer`: `id`, `seq_no`, `package_id` (cascade), `element_type`, `public_token`, `name`, `layout` jsonb, `payload` jsonb, `visible`, `look` (`inherit` \| `color` \| `mono`, default `inherit`), `sort_order`, `status`, timestamps, `deleted_at`.

A user lists and writes only their own packages. Layers have no owner column. Soft delete is the client path (`livestrap_package_soft_delete_single_record`, `livestrap_layer_soft_delete_single_record`). Overlay reads do not check the owner: `livestrap_get_output_by_token`, `livestrap_get_output_state_by_token`.

**Layout jsonb:** `x`, `y`, `unit` (`percent` \| `px`), `anchor`, `scale`, `width`, `height`.

- Placement is inset-from-anchor via `anchoredBoxCss`. The anchor picks a cell. X and Y are offsets from that cell. A centered axis ignores that offset (`anchorIgnoresAxis`) but the stored number stays. Do not add a second positioning model.
- Ticker text window is the exception: X, Y, width, and height are stage pixels from the top left (`tickerLayoutPixels`). Its anchor is stored `top-left` and not shown. The ticker background still uses the 9-grid.
- Logo `scale` is a CSS transform.
- Subtitle uses the same vertical placement. The box is shrink-to-fit. `layout.width` is not used. Anchor plus X and Y are the anchor point. `payload.style.textAlign` (`left` \| `center` \| `right`) says which edge of the box sits on that point. The box is never clamped to the stage. Clicking an anchor sets alignment to that side once. Alignment does not flip News or Show to Custom.

**Logo payload:** `imageUrl` (http(s) or an app path such as `/icons/3d/apps.png`, never `data:image`), `fileName`. Choose local image uploads PNG or WebP to the public bucket `livestrap-logo` and stores the public URL. Members only.

**Realtime:** topic `livestrap-output:{token}`. A full snapshot is broadcast when what OBS can see changes. A live cue is `{ kind: 'cue', layerId, index, cursor, seq }`. A title on/off or Live push is `{ kind: 'title', layerId, onAir, live, seq }`. Full fetch is `livestrap_get_output_by_token` on connect. A 30s poll calls `livestrap_get_output_state_by_token` (`rev`, cues, titles) and downloads the full output only when `rev` changes. `rev` excludes the live cue and `title.onAir` / `title.live.on`. A lost cue is recovered only when the database cue disagrees with the screen on two polls in a row. A failed request never blanks the overlay. Do not go back to fast polling.

**Subtitle payload:** `lines` (one cue per entry, a cue may contain `\n`), `index` (`null` = blank), `cursor`, `style.preset` (`news` \| `show` \| `custom`), optional `style.fontFamily`, `transition.duration_ms` (cue crossfade, not Package Appear). Paint on the same style object: `fontWeight` (`700` = bold), `italic`, `underline`, `strike`, `gradientTo`, `gradientAngle`. The font paints the whole cue. Latin runs on a CJK face use 0.4× tracking. `normalizeSubtitlePayload` must not re-parse stored `lines`.

**Clock payload:** `clock.format`, `clock.locale` (`zh-Hant` \| `en`), `clock.timeZone` (empty = viewer local), `clock.mode` (`live` \| `custom`), `clock.customBaseMs`, `clock.customPushedAtMs`. Custom shows only after Push. Optional `background` is placed apart from the text box.

**Weather payload:** `weather.location`, `weather.unitMode` (`alternate` \| `c` \| `f`), `weather.gapHum`, `weather.gapIcon`. Icons are Fluent Emoji 3D PNGs. The overlay calls Open-Meteo and caches one response per place for 10 minutes. `alternate` swaps °C and °F by wall-clock minute parity.

**Finance payload:** member-only. `finance.mode` (`crawl` \| `cycle`), `cycleIds`, `boardIds`, `secondsPerItem`, `speed`, `gap`, `fadeLeft`, `fadeRight`, `fadeWidth`, `rise` (`red` \| `green`). Symbols come from the built-in catalog, not free text. Quotes are not stored and are not part of `rev`. The overlay fetches Tencent quotes about once a minute and Frankfurter mid rates. A failed fetch keeps the last numbers. Crawl uses the ticker belt (default full width at the top). Cycle uses `breakingSlot` and a 9-grid card (default bottom right). Switching mode resets Place.

**Breaking payload:** `items` (`{ id, text, enabled }`), `breaking.secondsPerItem` (default 8, clamp 2–60), style, optional background, `transition.duration_ms`. Each stored character counts toward 24. Playback uses the shared wall clock (`breakingSlot` / `breakingItemAt`), not per-viewer history. Off then On joins the current slot. It does not restart at the first line. A deleted id, or one retired by Next pass, keeps its on-screen text until the slot ends. Apply now keeps the id so the on-screen copy changes in place.

**Ticker payload:** same `items`, style, and optional background. `ticker.direction` (`horizontal` \| `vertical`), `speed`, `gap`, `fadeLeft`, `fadeRight`, `fadeWidth`. The belt is `now × speed` (`tickerBeltPosition`). `--` renders as `——` and `...` as `……`. Vertical uses the same cells as Breaking and moves up. A deleted line stays until it scrolls off. Package Appear Fade keeps the belt moving until the opacity transition ends.

**Title payload:** under `payload.title`. `items`, `onAir`, `live`, `liveLayout`, `styles` (`a` / `b` / `c` = Primary / Secondary / Accent), `variants`. Templates: `strap`, `name-super`, `credit`, `name-source`, `name-stack`, `banner`, `locator`, `story-locator`. Each slot is `{ anchor, x, y, width, align }` in design pixels on a 1920-wide stage. Words do not push each other. Text longer than its box squashes inside that box only. Live has its own place, copied once from Story + locator when `liveLayout` is absent, then independent. Turning Live on takes queue Story + locator items off. On/off and Live Push broadcast the small title message, then `livestrap_layer_set_title_air`. Queue text edits still full-publish. Copy clears `onAir` and `live.on`.

Tokens share one `/o/:token` space. Do not add a token table.

## Publishing

The database is the source of truth. The Panel reads the output and broadcasts it. Never build an output snapshot in the browser.

- Layer content publishes only when `layerContentSignature` changes. `patchLayerPayload` and `patchLayerTransition` always publish.
- Take writes mix columns (`visible`, `sort_order`) and package fields. Name and role are not rendered, so they do not publish. The package token always publishes when mix, `duration_ms`, `look`, or `status` changed.
- A layer token publishes only when an overlay has announced Presence (`role: 'overlay'`), or when Presence is not ready within `PRESENCE_SYNC_WAIT_MS`.
- A failed read is never broadcast as an empty output.
- The list query never selects `payload`.

## On air and the stage

Panel On air is the real overlay: an iframe of `/o/{package token}` at 1920×1080, scaled down. Do not render On air from Panel draft state. Pending is `MixPreview` on the draft. Layer output ignores Package On/Off. The overlay root and the iframe use `color-scheme: light`.

Every stage lays out on a fixed 1920×1080 box and scales to fit (`ResizeObserver`, contain, centered). Elements never use `vh`, `vw`, `cqh`, or `cqw`. Type size is `calc(<size> * var(--ls-uh))` (`--ls-uh` is 10.8px). Desk-only outlines divide by `--ls-stage-scale`. No `will-change` on the canvas.

## Ownership

Studio gates the mix only: which layers exist, On/Off, z-order, Package Look, Appear. Layer content never waits for Take and never marks the package Unsaved. There is no Layer Studio mode. Package B&W greys every layer on output. The desk monitor uses Layer Look only. Each layer fades with the package `duration_ms`. Unchanged layers stay put. Tile order is z-order (first behind).

Cue patches only `index` and `cursor` (`livestrap_layer_set_cue`), with a small broadcast, then a coalesced write. Paste and Load replace `lines` and publish a full snapshot. `index = null` is blank. `cursor` stays.

Copy gives the new layer its own `public_token`. Another package inserts now. This package duplicates into the draft just after the source, name plus ` copy`, and opens the desk on the copy.

## Do not revive

A slot table, a second token scheme, fast overlay polling, or `data:image` inside `payload`.
