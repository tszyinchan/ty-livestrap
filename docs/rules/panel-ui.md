# Panel and Layer desk

Vocabulary and ownership: `docs/rules/livestrap.md`.

Top to bottom, no side navigation:

1. **Monitor bar.** One row in both modes: Back, package name, Studio/Direct, sync status, Preview, Take, Program. Direct keeps both monitors and disables Take. A package is created from the list, so the Panel always opens an existing package. Settings sit on the right, label above each control: Channel/Source, Appear (room reserved for the ms field), Look, Alpha/Dim, Enlarge Program, Copy OBS, Delete package. Nothing in the bar moves when the mode or Fade/Cut changes. Below 1120px the settings hide behind the sliders button and open as a floating card. Esc or the scrim closes it. The monitors stay.
2. **Layer strip.** Always visible. One card per layer, the same width as the bar monitors. The bar under the picture is drag handle, visibility switch, name. Drag the handle to reorder. No heading, no status dot, no overflow menu. A dotted card of the same outer size holds the type dropdown and a larger plus button. Click the selected card again to close the desk.
3. **Desk.** The router outlet. The package owns Copy OBS and Delete package. The layer owns copy-to-package, the layer OBS URL, and Delete layer, on the Settings tab only.

The host is a size container. The bar and the strip keep their height (the strip scrolls sideways). The desk fills the leftover height and scrolls inside the tab. The page itself does not scroll.

## Edit mode

Stored per package in `localStorage` under `livestrap-package-edit-mode:{id}`.

| Mode | Monitors | Mix | Take |
|---|---|---|---|
| Studio (default) | Preview and On air | Waits for Take: name, role, Appear, Package Look, layer existence, On/Off, z-order | Required |
| Direct | Preview and On air | Auto-saves after about 450ms | Disabled. A package is saved from the list before the Panel opens, so Take is never Create |

Layer content is never gated by Take. Hide, Take, edit, show, Take is the safe mix workflow.

## On air

- Preview is `MixPreview` on the draft. On air is `OutputFrame`: the real `/o/{token}` iframe at 1920×1080, scaled. A package that has never been created has an empty On air.
- The iframe stays mounted when Studio and Direct switch.
- Enlarge Program opens the On air dialog (no enter animation), up to about 1600px wide, sharing Alpha/Dim. It is disabled until the package exists.
- One Alpha/Dim control drives the bar, the cards, the desk, and the enlarged Program.

## Controls

Buttons, segmented toggles, inputs, and selects are 28px tall. The wheel directives are `appWheel` and `appWheelSelect` in `wheel.directive.ts`. Hover is enough. Up increases a number. Down moves a dropdown to the next option and stops at the ends. Alt is the fine step. Shift is the coarse step. An unchanged value emits nothing. The font wheel never lands on Other. Cue milliseconds never become Cut from the wheel (floor is `WHEEL_MIN_FADE_MS`).

Either-choice groups use `app-segmented` (role, Fade/Cut, Color/B&W, Alpha/Dim, Live/Custom, Solid/Gradient, Align, Studio/Direct). The anchor is the 3×3 `app-anchor-grid`. Desk tabs are the tab row, not a dropdown. Bold, italic, underline, and strikethrough are independent toggles. Take and Create are the primary button. Delete is the danger button. Layer visibility is the compact switch, not `app-segmented`.

## Desktop

`/panel/:id` locks the viewport to a desktop width while it is open, and restores it on leave. The list stays responsive. The overlay stays `width=device-width`. Below 1120px the settings collapse, tabs wrap, and the content page can hide its monitor.

## Desk

- One preview of that layer. It uses Layer Look only (`layerLookOnly`) and `forceVisible`, so Package B&W and Package Off do not hide it. It does not use Package Appear duration.
- Tabs for every layer except Title: Content, Style, Settings. Title: Content, Text style, Item style, Settings. Changing layers returns to Content.
- Content: monitor, live controls, queue. No on-air reminder row.
- Style: Place (anchor, X, Y, and where the element has them width and height, all px), then the shared text-style editor, then the layer transition. Subtitle and Breaking own Fade/Cut plus ms, labeled as the layer's own, not Package Appear.
- Settings: name, Layer Look, copy to package (this package first), layer OBS URL, Delete layer.
- Display is px. Storage stays vh or percent and is written only when the operator edits. Font px = vh × 10.8. Percent X and width × 19.2. Percent Y and height × 10.8.
- Title Content has the Live bar (suggestions from `livestrap-title-live-history:{token}`, 15 per field) and the queue. Item style has nine small tabs, Live last, as its own copy of Story + locator.
- Breaking and Ticker share the news queue. Breaking refuses a line over 24 characters and marks 20 or more as small. While the layer is on air, an edit offers Apply now or Next pass.
- Greyscale is a filter and always cuts. Package Appear only drives opacity.

## Logo and Subtitle

- Logo place is the anchor grid, X, Y, and Scale. No unit dropdown and no Width. A centered axis shows — and ignores input. The stored number remains. Outline is desk-only: a yellow rim and a red shadow. OBS has no box.
- Subtitle place adds Align under the anchor. Style has no second align control.
- Cue controls keep the words Blank and Load .txt / .srt.
