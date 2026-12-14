# LiveStrap — Panel regression script

Adapted from the Jaxfr CG script for Phase 5. The same script in Traditional Chinese is `docs/panel.regression.zh-Hant.md`. Update both when Panel, Layer desk, or overlay behavior changes. A change is not done until the affected rows match the app.

| | |
|---|---|
| Routes | `/panel`, `/panel/new`, `/panel/:id`, `/panel/:id/layer/:layerId` |
| Overlay | `{origin}/o/:token` on the same host. No auth, no Aero CSS, transparent page |
| Account | A member on the Supabase project this app is pointed at. Not a guest. The Docker seed user `dev-member@livestrap.test` exists only on the local stack |
| Result log | `docs/regression-runs/YYYY-MM-DD.md` (gitignored) |

Run the scenes in order, then CLEANUP. On a failure, record it and stop editing code until the row is understood. A screenshot is not a pass. The owner runs `ng serve` in a visible terminal. The browser pass uses a tab the owner can see.

Package names in this script are fictional. Do not use real broadcaster branding.

| Code | Name | Use |
|---|---|---|
| PKG_A | `[TEST] Station One` | Channel package, starts with a Logo layer |
| PKG_B | `[TEST] City Desk` | Source package |

## Before you start

- [ ] `http://localhost:4200` opens (`npm start`)
- [ ] The app is talking to a Supabase project whose tables already exist. That is either the hosted project (same habit as Jaxfr) or the local Docker stack. You do not need both
- [ ] Signed in as a member. The landing page says all elements are unlocked. A guest session fails image upload and Finance on purpose
- [ ] `/panel` has no package whose name starts with `[TEST]`

## A — Two packages

| # | Do | Expect |
|---|---|---|
| A1 | Open `/panel` | Package list inside a window titled Packages. Search, Refresh, and New package are on that window. There is no app side nav |
| A2 | New package. Enter PKG_A and confirm | The package is saved immediately and the Panel opens at `/panel/:id` in Studio. Status is On air. Copy OBS is enabled. Take is enabled. There is no Create step |
| A3 | New again. Name = PKG_B. Role = Source. Create | Both packages exist |
| A3b | Open the list | Only packages owned by this user |
| A3c | Change the address to another user's `/panel/:id`. Skip if you have no other id | Load fails, a toast shows, and the app returns to `/panel`. That package's name and layers are not shown |

## B — Panel, Stage, On air

| # | Do | Expect |
|---|---|---|
| B0 | Open PKG_A. Switch Studio to Direct | Preview and Program both stay. Take is disabled (Direct saves itself). Switch back to Studio and Take works again |
| B0a | Direct: toggle the Logo, or change Look | About 0.5s later the status is On air. No Take |
| B0b | Package has a Ticker that is moving. Direct: toggle it or change Look | Status returns to On air. The Ticker animation does not keep clearing the save |
| B1 | Studio. Bar is Preview, Take, Program, then package settings (role, Appear, Look, Alpha/Dim, Enlarge Program, Copy OBS, Delete package). Below that, the layer strip. Click the Logo card | Card bar is drag handle, visibility switch, name. The desk opens under the strip. No separate on-air banner |
| B1b | In a Layer desk, Delete layer, confirm | Stay on `/panel/:id`. One less card. In Studio the database write waits for Take |
| B1c | List to Panel, open a card, click the same card to close it, Back, New package | URLs stay under `/panel`. Copy OBS copies `{origin}/o/{token}` |
| B1f | Delete an existing package | Confirm dialog: "Delete this package and its layers?". Delete soft-deletes and returns to `/panel`. Cancel or Esc leaves the package |
| B1a | Studio: add a Logo and do not Take. Look at the desk monitor | The desk shows the draft. Layer content is not written until the layer has a database id. After Take, later content edits go live without another Take |
| B1d | Studio: change Scale or the image of a Logo that already has an id. Do not touch On/Off | The package does not become Unsaved. On air and the overlay update the content immediately |
| B1e | Studio: turn the Logo off, Take, open the desk, change Scale | Pending and On air omit that layer. The desk monitor still shows it. Turn it on and Take to put it back in the mix |
| B1g | Member account. Logo that has been Taken: Choose local image (PNG or WebP, under 1.5 MB) | About 0.5s later On air and the overlay show the Storage URL. A guest is told that upload needs a member account |
| B2 | Change Logo anchor, X, Y, Scale (Studio, layer already has an id) | Pending and On air both move. No Take. The package is not Unsaved. Top right with a small X and Y sits near the top right. Outline is a box on the desk only; OBS has no box |
| B2a | Logo style page, Place | 3×3 anchor, X, Y in px, Scale, Outline. No unit dropdown and no Width. Hover X, Y, or Scale and the wheel changes the value |
| B2k | Logo and Subtitle. X = 4, Y = 4. Click each of the nine anchors | Corners sit in the matching corner, about 4 away from the edges. Top and bottom center hug only that edge. Center left and right hug only that side. The graphic stays on the canvas |
| B2l | Logo or Subtitle, Top center | X shows — and ignores typing and the wheel. Y still works. Center left greys Y. Center greys both and the graphic sits in the middle |
| B2m | At Top left set X to 20, switch to Top center, switch back | Top center ignores X. Back on Top left, X is still 20 |
| B2n | Subtitle Place. Click anchor Top left | Align becomes Left. The box's left edge is on the anchor. Then Align right: the right edge moves to that same anchor and the box grows left. News or Show does not become Custom |
| B2o | Subtitle, Bottom right, X = 4, Y = 11. Align right, center, left | Right: the box stays on screen. Center: half the box is past the right edge. Left: the box is off screen. Vertical position stays the same on the tile, the desk, and the overlay |
| B2p | Add a Subtitle | Default is bottom center, align center, about 11% up. Place has X, Y, and Scale, not Width. Style has no separate align dropdown |
| B2b | Leave the desk (close the card, or Back) | No unsaved-changes prompt. Layer content is always live |
| B2e | In Studio and in Direct: change Scale, toggle visibility (Take in Studio), change Look, cue Down, with the overlay open | Program is an iframe whose src is `/o/{package token}`. It matches the overlay (place, size, grey, caption) about 0.5–1s later. Switching Studio and Direct does not reload that iframe |
| B2e2 | Package with Title (Story + locator on), Clock, Weather, and Logo. OBS Browser Source 1920×1080 on the same package URL | Panel On air (small and enlarged) matches OBS in place, size, wrapping, squeeze, stroke, and shadow, apart from scale |
| B2e3 | Enlarge Program. Also try it before the first Create | Disabled until the package exists. Then a dialog opens with no enter animation. Alpha and Dim match the small monitors. Close or Esc dismisses it |
| B2e4 | Alpha, then Dim | Checkerboard, then the dim plate. Not an opaque white or black page. LiveStrap has one theme |
| B2f | Drop the network (or block Realtime) and change Scale | An error toast. On air and OBS keep the previous picture |
| B2g | Subtitle font, size, color, stroke. Compare the layer card and the desk | They match |
| B2h | One Logo on the card, the desk, and the overlay | Same relative place and size. px is authored against 1920, not blown up to the tile |
| B2h2 | One Title with a long line, a two-line Subtitle, and a Clock, on the card, desk, Preview, On air, and OBS | Only the scale differs. Wrap point, squeeze, stroke, and shadow match. The stage element is 1920×1080 with a CSS scale |
| B2h3 | Open `/o/{token}` and stretch the window away from 16:9 | The picture stays 16:9 and centered. Type size does not follow the window height alone |
| B2h4 | Turn Outline on for a Logo and a Title | The box is visible on the desk monitor. OBS and On air have no box |
| B2i | Cue a Subtitle, reload the Panel, cue Down | The overlay changes immediately, not after the 30s poll |
| B3 | The one Alpha / Dim control | Preview, Program, every layer card, the desk, and the enlarged Program change together |
| B4 | Studio: toggle the Logo | The card dims but the thumbnail remains. Preview fades. On air waits for Take. The desk still shows the layer. The package is Unsaved |
| B5 | Take | On air catches visibility, order, and package fields. Take does not rewrite layer content |
| B6 | On the dashed card, pick Logo and press +, then Subtitle and + | Each adds a card the same width as the bar monitors |
| B6b | Add a Subtitle, cue it, do not Take | The overlay changes at once. After the layer has an id, layout, Look, and style also go live without Take |
| B7 | Two Logos on, Take, open the overlay, turn one off, Take | That layer fades. The other does not blink |
| B8 | Appear = Cut, Take, toggle, Take | The host cuts |
| B8a | Appear = Fade. Toggle Logo Look between Color and B&W | Look cuts. Visibility still uses Appear |
| B8b | Package Look = B&W (Taken). Layer Look = Color | Cards, package monitors, and OBS are grey. The desk monitor stays in color |
| B9 | Drag to reorder in Studio, then Take | On air and the overlay wait for Take |
| B10 | Package Look = B&W in Studio, then Take | On air stays in color until Take |
| B11 | Subtitle Look = Color, package B&W, Take | Still grey |
| B12 | Style = Show, do not Take (layer has an id) | On air and the overlay switch to Show. The package is not Unsaved |
| B13 | Copy a Subtitle to PKG_B | New layer, blank air |
| B13a | Copy to this package | New card after the source, name ends with ` copy`, visible. The desk opens the copy. Studio: Pending has it, On air waits for Take. Direct: on OBS after about 0.5s. The copy has its own overlay URL |
| B14 | Studio, layer has an id: change Scale and do not Take | On air changes. Visibility still needs Take. Scale does not mark the package Unsaved |
| B15 | Cue = Cut. Cue down | The caption cuts |
| B16 | Narrow the window to a phone width | The Panel stays a desktop layout. Below about 1120px, package settings move behind the sliders button |
| B17 | Load an `.srt` of about 2000 cues, some with two lines. Click a middle row | Panel On air and the overlay show that cue. A two-line cue is one row. Reload keeps the count |
| B18 | Cue Down about 20 times | The overlay ends on the same cue as the Panel |
| B19 | Subtitle desk at 1920 wide, then narrower than about 1300 | Place, style, cue, and the queue are reachable. The desk scrolls when it does not fit. Fonts are grouped. Other opens a text field |
| B20 | Pick a CJK font, a line with Chinese and `English 123`, then Bold, Italic, Underline, Strikethrough, and Gradient | One family for the whole line. Latin tracking stays tighter than CJK. Gradient adds an end color and an angle. The stroke stays one color. Turning Gradient off returns to a solid fill |

## C — Package output

| # | Do | Expect |
|---|---|---|
| C1 | Copy OBS and open it | `{origin}/o/{token}`. The page is transparent. A bad token is blank |
| C1b | Open that URL in a private window with no session | The picture still shows. It is not sent to `/` |
| C2 | Studio: change Scale, do not Take | The overlay and On air change (layer content is direct) |
| C3 | On the desk, copy the layer OBS URL | That URL draws only that layer |
| C4 | Overlay already open. Cue Down | The overlay changes at once. It does not wait for the 30s poll |

## T — Traffic

Watch the network panel. Picture behavior must match the rows above.

| # | Do | Expect |
|---|---|---|
| T1 | Leave the overlay open for 2 minutes | About every 30s, one `livestrap_get_output_state_by_token`. No `livestrap_get_output_by_token` on that timer |
| T2 | Cue Down about 10 times | The overlay updates immediately. The poll still calls the state RPC only. The cue RPC still writes |
| T3 | Change only the layer name (it has an id) | The row updates. No new Realtime broadcast and no full output fetch. The overlay does not blink |
| T3b | Change Scale, anchor, Look, or style | The overlay updates within about 0.5–1s |
| T4 | Studio: change only the package name or role, then Take | No broadcast. Take of visibility, order, duration, or Look does update the overlay |
| T5 | Only the package overlay is open. Change layer content | The package overlay updates. A layer-token channel with no listener is not broadcast. Open a layer overlay and the next edit updates that tab too |
| T6 | After Take | No immediate full reload of `livestrap_package` plus every `livestrap_layer`. On air and layer ids are correct |
| T7 | Drop the network for 30s, then restore it | The overlay keeps the last picture. After reconnect it aligns with one full fetch |

## W — Mouse wheel

| # | Do | Expect |
|---|---|---|
| W1 | Logo desk, hover X and scroll | Step 0.1. Alt 0.01. Shift 1. The preview updates. The desk does not scroll |
| W2 | Scroll Scale down to the end | Stops at 0.05. Further scrolls do not write |
| W3 | Subtitle: size, tracking, leading, scale X, scale Y, stroke, shadow distance, radius, one step each | Steps 0.1, 0.01, 0.05, 0.05, 0.05, 0.01, 0.5, 0.5. News becomes Custom |
| W4 | Tracking at 0.104, scroll up one step | Snaps to 0.11, then 0.12 |
| W5 | Shadow angle 135, scroll up, pass 360, then scroll down from 0 | Step 15 (Alt 1, Shift 45). After 360 it wraps to 0. From 0, down goes to 345 |
| W5b | Gradient angle, after Gradient is on | Same steps and wrap as the shadow angle |
| W6 | Scroll cue ms down to the end | Stops at 50. It does not become Cut, and the field stays. Up stops at 5000 |
| W7 | Scroll cue ms for about 2 seconds | One `livestrap_layer` update and one publish, about 0.5s after the wheel stops |
| W8 | Package Appear ms, Studio | Step 50. OBS waits for Take |
| W9 | Hover the font dropdown and scroll | Fonts change in menu order, including Default. It never lands on Other. It stops at the end |
| W10 | Hover Copy to package and scroll | Moves through Choose and the packages. It does not copy |
| W11 | X is ignored by a centered anchor (shows —) | The wheel does nothing |

## Clock and Weather

| # | Do | Expect |
|---|---|---|
| K1 | Add a Clock | Desk has background, text place, style, and clock settings. The stage shows the time and it advances every second |
| K2 | Format `y年M月d日 HH:mm:ss`, language Traditional Chinese | The picture shows 年, 月, 日, and a Chinese weekday when the format includes EEEE |
| K3 | Time zone Tokyo | The clock moves to Tokyo, one hour from Hong Kong |
| K4 | Custom. Enter a time on the minute. Push | That time shows at once and then advances. Editing the field without Push does not go to OBS |
| K5 | Switch back to Live | Current time |
| K6 | Pick a background, anchor it apart from the text, then Clear | Image and text place separately. Clear leaves the text |
| K7 | Add Weather. Search Tokyo and pick it | One row: temperature, humidity, icon. Hong Kong has data before a pick |
| K8 | Wait for a minute boundary, or set Celsius or Fahrenheit | Alternate swaps °C and °F on odd and even minutes. A fixed unit does not swap |

## Breaking and Ticker

| # | Do | Expect |
|---|---|---|
| N1 | Add Breaking | Background, queue, seconds each, fade or cut, background place, text place (height), style. Two sample items, one character per line |
| N2 | Type more than 24 characters and Add | It is refused. 20–24 is allowed and marked Small |
| N3 | Paste three lines, one of them over 24, and Append | Legal lines are added and the skipped line numbers are named. Replace all replaces the queue. Load .txt appends |
| N4 | Drag, move up and down, disable a line, delete a line, Clear all | Order and switches update immediately. A disabled line is skipped. Clear asks first, then the picture is empty |
| N5 | Several lines, desk and overlay | Each item holds for Seconds each, then wraps to the first. Fade overlaps. Cut does not. One line stays |
| N6 | Delete the item that is on screen | It finishes its hold, then the next enabled line plays |
| N7 | While on air, edit a line as Next pass, and another as Apply now | Next pass waits until that item is due. Apply now replaces it if it is the one on screen. Every surface matches |
| N8 | Add a Ticker. Fade left and right. Include `--` and `...` | Text moves right to left with a gap. The edges fade. The background does not. Defaults are X 0, Y 993.6, width 1920, height 86.4. `--` renders as `——` and `...` as `……` |
| N9 | Delete a line that is still crawling | It crawls off. It does not vanish |
| N10 | Turn Breaking or Ticker off, then on | Playback does not restart at item 1. Breaking shows the item for this slot. The Ticker window is already full and moving. Overlay, On air, the card, and the desk share that slot |
| N11 | Breaking with a background, on the desk, `/o/`, and OBS | Vertical text sits on the background. Width does not follow the character count |
| N12 | On the Ticker, raise and lower Style size in OBS | Size and gap follow. `/o/` and Panel On air match, apart from scale |
| N13 | One Breaking (4 seconds each) on OBS, `/o/`, On air, and the card | The same item, changing together within one fade. Reloading one surface lands on that item |
| N14 | The same Ticker on those four surfaces. Hide the Panel tab for a minute | Positions match, apart from scale. Coming back jumps to the shared position |
| N15 | While a Ticker runs, delete the visible item or change Speed | The visible run finishes. New text lines up across surfaces |
| N16 | Open Text place on a Ticker that used to be 100% wide | Still full width at the bottom, in px: X 0, Y 993.6, width 1920, height 86.4. No anchor |
| N17 | Width 800, X 100, Y 40 | The text window is 800×86.4 with its left at 100 and its top at 40. The background does not follow |
| N18 | Direction Up. X = 0, then a negative X. Two items, one with `COVID-19`, `12`, and `。，「」` | The column's left edge is X. Zero is the left of the frame, not centered. Each Han character is upright, one cell, moving up. `COVID` is rotated 90 degrees clockwise. `-` and `12` stay upright. `，。` sit in the top right of the cell. `「」` use the vertical glyphs. Height is the visible length. Fade top and bottom fade the edges, not the background |
| N19 | Package Appear is Fade. Turn off an Up ticker | The text keeps moving while the layer fades, and stops only once it is invisible. Cut removes it at once |
| N20 | The same Up ticker in OBS and `/o/` | The same vertical slot, apart from scale. After a Speed change, new text matches |
| N21 | A Breaking item near 24 characters, then a short one | Both have the same width. The long one only squeezes vertically |
| N22 | Fade from the long item to the short one | The short item fades in at its own height. It does not grow after the fade |
| N23 | Play `測試：「直排（垂直）」A股漲3.5%"Test" (12)` on Breaking or an Up ticker | One character per cell, top to bottom. `「（）` become `﹁︵︶﹂`. The decimal point in `3.5` stays half-width and the digits stay upright. `A` stays upright. `Test`, the quotes, and the parentheses in `(12)` rotate 90 degrees clockwise. The digits do not |

## Title

| # | Do | Expect |
|---|---|---|
| U1 | Add a Title | Four tabs: Content, Text style, Item style, Settings. The queue has one sample item and nothing is on screen yet |
| U2 | Strap, type a headline, Push, turn that row on | White text at the bottom. Turning it off fades it out, or cuts if Appear is Cut |
| U3 | Build Name super, Credit, Name + source, Name stack, Banner, Locator, and Story + locator | Each template shows only its fields. Name super and Credit are two boxes. Name + source puts Name at the top left, Title on the next line and wider, Source at the top right. Name stack has a short Name and a long Title. Story + locator puts Locator at the top right and Subhead on the next line, wider than the headline. Banner uses Accent |
| U4 | Two rows of one template | They stack in one place. Different templates can be on together, each with its own place |
| U5 | Text style: Primary, Secondary, Accent. Enlarge Primary (px) and recolor Accent | One editor, three slots in the read-only table. Size is px (vh × 10.8), within 0.1px of what you typed. Strap headline, Name super's Name, Locator, Story + locator's headline, and Live's headline grow together. Banner uses Accent. Text not yet pushed stays off screen |
| U6 | Item style: pick a template, upload a background, move one word's anchor, Clear | Background and each word place on their own. Clear leaves the text. Outline boxes are desk-only. Background X and Y are px |
| U7 | A very long Name and a very long Source on Name + source | Name squeezes inside its own box. Source's box does not move, and a long Source only squeezes itself, still aligned right |
| U8 | Live: change the headline and do not Push | The label on the right stays the previous on-air text, or —. Push or Enter updates that field only. Clear, to the left of Push, blanks the field and the air text. The suggestion list keeps the line. Turning Live on uses the Live place and turns off any Story + locator queue row that was on |
| U8b | Push two different Live headlines, then pick the first from the field | Suggestions are the last lines pushed on this layer for that field (headline, subhead, and locator are separate, 15 each, newest first). Picking one only fills the field. Copying the layer or changing computers drops the list |
| U9 | While the layer is on air, toggle a queue row | It reaches the picture in about one round trip, not a full package snapshot. Style edits and edits to a row that is already on still publish the package output |
| U10 | Copy the Title to another package | The queue is there. Nothing is on, and Live is off |
| U11 | Item style, Name + source. Change Source Y and change it back. Shrink Source width, Align center, then right. Move the anchor to the middle row | The two words do not push each other. Width only changes Source's box. A short word sits in the box by Align. The middle row shows — for X or Y and keeps the number |
| U12 | Item style, Live. Change the headline width, then open Story + locator | Live's width is the new one. Story + locator is unchanged. Live on air uses the Live box. A queue Story + locator uses its own. Both pages say they are separate copies. The queue form's eight template tabs do not include Live |

## P — Layout

Compare one package before and after. OBS pixels must match. Content edits go out without Take. Take is for structure: add or delete a layer, visibility, order, and package fields.

| # | Do | Expect |
|---|---|---|
| P1 | At 1920 wide, open a package that has Logo, Subtitle, Clock, Weather, Breaking, Ticker, Finance, and Title | Top to bottom: monitor bar (Preview, Take, Program, then settings), layer strip (one card per layer, dashed add card the same height), then the desk. No side nav |
| P2 | Drag a card, toggle its switch, open Settings | Order and visibility are structure (Take in Studio). Settings is a desk tab. The card has no overflow menu |
| P3 | Logo, Subtitle, Clock, Weather, Breaking, Ticker, and Finance use Content, Style, Settings. Title uses Content, Text style, Item style, Settings | The active tab joins the panel. Inactive tabs are shorter. Changing layers returns to Content |
| P4 | Content page | Monitor (16:9), then the live controls, then the queue. No "on air" banner. At 1920 it does not need a page scroll |
| P5 | Style page | Place (anchor, X, Y, and where relevant width and height, all px), then style (shared editor, font in px; Logo says it has no text style), then the layer transition. Subtitle and Breaking have Fade, Cut, and ms, and the hint says this is not Package Appear |
| P6 | Settings | Name, layer Look, copy to package, layer OBS URL, Delete layer. Package-level Copy OBS and Delete package stay on the monitor bar |
| P7 | px conversion: font px = stored vh × 10.8. X and width px = percent × 19.2. Y and height px = percent × 10.8. A px layout is ×1. Open, change tabs, change nothing, come back | The numbers are the stored ones. Not editing does not write. Typing and reading back is within 0.1px |
| P8 | Click every anchor cell | The cell is the stage position. Center row or column shows — for X or Y |
| P9 | Queue template tabs, Title style slots, item-style templates | Small tabs. Time zone and the clock format stay dropdowns. Fade, Cut, Align, and B I U S stay toggles |
| P10 | About 960 wide | Package settings collapse behind the sliders button. The strip stays. Tabs wrap. The layer monitor is about 480×270. Content has Show monitor / Hide monitor |
| P11 | Shorten the window so the content page does not fit, then narrow it so the style fields overflow | The page itself does not scroll. The bar and the strip stay put. The desk fills what remains and scrolls inside the tab. The big tabs stay at the top of the desk |
| P12 | Edit Subtitle, Breaking, or Ticker style, and the shared editor on Clock, Weather, and Title. Look at News and Show defaults | Fields show the effective on-air value (News 5.6vh is 60.5px), not a blank. Editing any field turns News or Show into Custom |

## Finance

Member account. A guest cannot add Finance.

| # | Do | Expect |
|---|---|---|
| F1 | Add Finance | Content page: Crawl or One by one, and the blue-chip switches, all on by default. Codes outside the catalog cannot be typed. Turn one off and it leaves the crawl. A dark bar at the top moves right to left. Each cell has the code, the Chinese name, the price, an arrow, and the change. Default is full width at the top |
| F2 | One by one | Place resets to the bottom right. The right column can include indices and rates. One red card, then a fade to the next. Seconds and Fade or Cut apply to that card |
| F3 | Rise = Green up, then Red up | Positive changes follow. Crawl and One by one share it |
| F4 | Drop the network, or wait through a quote failure | The last numbers stay. They are not blank. After recovery they update within about a minute. Rates are the day's mid price |
| F5 | The same Crawl in OBS and `/o/` | The same cell, apart from scale. After a Speed change, the next cell matches |
| F6 | A Ticker at the bottom and a Finance crawl at the top | They crawl on their own. The Ticker queue and the Up direction are unchanged |
| F7 | On the style page, set a Finance background, move its anchor, Clear | The background is separate from the text window. With an image, the dark bar and the red card turn transparent and the text stays. Clear restores the dark bar or the red card |

## CLEANUP

| # | Do | Expect |
|---|---|---|
| Z1 | Delete PKG_A and PKG_B | The list has no name starting with `[TEST]` |
