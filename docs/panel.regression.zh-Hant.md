# LiveStrap — Panel 回歸劇本（繁體中文）

與 `docs/panel.regression.md` 是同一份劇本。改 Panel、Layer desk 或 overlay 的行為時，兩份一起改。對應的列和畫面不一致，那次改動就不算完成。

畫面上的按鈕、分頁、模式名稱維持英文，因為產品介面是英文。下面「做什麼」裡的英文就是你要點的字。

| | |
|---|---|
| 路由 | `/panel`、`/panel/new`、`/panel/:id`、`/panel/:id/layer/:layerId` |
| Overlay | 同一個網址上的 `{origin}/o/:token`。沒有登入、沒有 Aero、頁面透明 |
| 帳號 | 這支 app 當下連到的那個 Supabase 上的會員，不要用訪客。Docker 種子帳 `dev-member@livestrap.test` 只存在本機 |
| 結果紀錄 | `docs/regression-runs/YYYY-MM-DD.md`（不進 git） |

先把場景依序做完，最後一定做 CLEANUP。某一列失敗就記下來，先不要改程式，等弄懂那一列再說。截圖不算通過。`npm start` 由你在看得到的終端機跑。瀏覽器分頁也要是你看得到的那一個。

套件名稱是虛構的，不要用真實電視台的名字。

| 代號 | 名稱 | 用途 |
|---|---|---|
| PKG_A | `[TEST] Station One` | Channel 套件，一開始就有一層 Logo |
| PKG_B | `[TEST] City Desk` | Source 套件 |

## 開始之前

- [ ] `http://localhost:4200` 打得開（`npm start`）
- [ ] App 連到一個已經有這些表的 Supabase。可以是雲端（和 Jaxfr 一樣），也可以是本機 Docker。不必兩個同時開
- [ ] 以會員登入。首頁寫所有元素都已解鎖。訪客上傳圖片和 Finance 會被拒絕，這是故意的
- [ ] `/panel` 沒有名稱以 `[TEST]` 開頭的套件

## A — 兩個套件

| # | 做什麼 | 預期 |
|---|---|---|
| A1 | 打開 `/panel` | 一個標題為 Packages 的視窗。上面有搜尋、Account、Refresh、New package。沒有側邊選單 |
| A2 | New package。輸入 PKG_A 並確認 | 套件立刻存檔，Panel 在 `/panel/:id` 以 Studio 打開。狀態是 On air。Copy OBS 可按。Take 可按。沒有另一步 Create |
| A3 | 再 New。名稱 = PKG_B。Role = Source。Create | 兩個套件同時存在 |
| A3b | 看清單 | 只有這個使用者自己的套件 |
| A3c | 網址改成別人的 `/panel/:id`。沒有別的 id 就略過 | 讀取失敗並出現 toast，回到 `/panel`。不會看到那個套件的名稱或層 |

## B — Panel、Stage、On air

| # | 做什麼 | 預期 |
|---|---|---|
| B0 | 打開 PKG_A。Studio 改成 Direct | Preview 和 Program 都還在。Take 停用（Direct 自己存）。改回 Studio 後 Take 又能按 |
| B0a | Direct：切換 Logo 的顯示，或改 Look | 大約 0.5 秒後狀態是 On air。沒有 Take |
| B0b | 套件裡有正在跑的 Ticker。Direct：切換顯示或改 Look | 狀態回到 On air。Ticker 的動畫不會把自動存一直清掉 |
| B1 | Studio。列上是 Preview、Take、Program，然後套件設定（role、Appear、Look、Alpha/Dim、Enlarge Program、Copy OBS、Delete package）。下面是層的長條。點 Logo 卡 | 卡片底部是拖曳把手、顯示開關、名稱。Desk 在長條下面打開。沒有另外一條 On air 提示 |
| B1b | 在 Layer desk 按 Delete layer 並確認 | 人還在 `/panel/:id`。少一張卡。Studio 下要等 Take 才寫進資料庫 |
| B1c | 清單進 Panel，打開一張卡，再點同一張卡關掉，Back，New package | 網址都在 `/panel` 底下。Copy OBS 複製的是 `{origin}/o/{token}` |
| B1f | 刪除一個已存在的套件 | 確認框文字是 “Delete this package and its layers?”。Delete 是軟刪除並回到 `/panel`。Cancel 或 Esc 則套件還在 |
| B1a | Studio：加一層 Logo，不要 Take。看 desk 的小監看 | Desk 看得到草稿。這層還沒有資料庫 id 之前，內容不會寫出去。Take 之後，後來改內容不必再 Take 就會播出 |
| B1d | Studio：改一個已經有 id 的 Logo 的 Scale 或圖片。不要動 On/Off | 套件不會變成 Unsaved。On air 和 overlay 立刻更新內容 |
| B1e | Studio：關掉 Logo，Take，打開 desk，改 Scale | Pending 和 On air 都不畫這層。Desk 監看仍看得到。打開再 Take，才回到混音 |
| B1g | 會員。已經 Take 過的 Logo：Choose local image（PNG 或 WebP，1.5 MB 以內） | 大約 0.5 秒後 On air 和 overlay 換成 Storage 網址。訪客會被告知上傳需要會員 |
| B2 | 改 Logo 的 anchor、X、Y、Scale（Studio，層已有 id） | Pending 和 On air 一起動。不必 Take。套件不是 Unsaved。Top right 加小的 X、Y 會靠右上。Outline 只在 desk 有框，OBS 沒有 |
| B2a | Logo 的 Style 頁，Place | 3×3 anchor、X、Y（px）、Scale、Outline。沒有單位下拉，也沒有 Width。滑鼠停在 X、Y 或 Scale 上滾輪可加減 |
| B2k | Logo 和 Subtitle。X = 4、Y = 4。九個 anchor 逐一點 | 四個角落各自靠對應角落，離邊大約 4。Top/Bottom center 只靠上或下。Center left/right 只靠左或右。圖始終在畫面內 |
| B2l | Logo 或 Subtitle 選 Top center | X 顯示 —，打字和滾輪都無效。Y 仍可用。改選 Center left 則 Y 變灰、X 可用。選正中 Center 則 X 和 Y 都灰，內容在畫面正中 |
| B2m | 先在 Top left 把 X 設成 20，換成 Top center，再換回 Top left | 在 Top center 時 X 被忽略。換回來 X 仍是 20 |
| B2n | Subtitle 的 Place。點 anchor Top left | Align 變成 Left。字框左緣在 anchor 點上。再手動點 Align right：框的右緣移到同一個點、往左延伸。News 或 Show 不會變成 Custom |
| B2o | Subtitle，Bottom right，X = 4、Y = 11。依序點 Align right、center、left | right：整框在畫面內。center：一半超出右緣。left：整框在畫面外。垂直位置三次相同。卡片、desk、overlay 一致 |
| B2p | 新增 Subtitle | 預設 bottom center、align center，大約離底部 11%。Place 有 X、Y、Scale，沒有 Width。Style 沒有另一個對齊下拉 |
| B2b | 離開 desk（關掉卡片，或 Back） | 沒有未儲存提示。層的內容一律即時 |
| B2e | Studio 和 Direct 都做：改 Scale、切換顯示（Studio 要 Take）、改 Look、cue Down，同時開著 overlay | Program 是一個 iframe，src 是 `/o/{package token}`。大約 0.5–1 秒後和 overlay 一致（位置、大小、灰階、字幕）。切換 Studio / Direct 時這個 iframe 不會重新載入 |
| B2e2 | 套件含 Title（Story + locator 開著）、Clock、Weather、Logo。OBS Browser Source 1920×1080 開同一個套件網址 | Panel 的 On air（小的和放大的）和 OBS 的位置、大小、換行、壓扁、描邊、陰影一致，只差縮放 |
| B2e3 | Enlarge Program。也在第一次 Create 之前試一次 | 套件還沒建立時按鈕停用。建立後開一個沒有進場動畫的對話框。Alpha / Dim 和小監看同步。Close 或 Esc 關掉 |
| B2e4 | 先 Alpha 再 Dim | 先是棋盤，再是暗底。不是一塊不透明的白或黑。LiveStrap 只有一個主題 |
| B2f | 斷網（或擋住 Realtime）再改 Scale | 出現錯誤 toast。On air 和 OBS 維持舊畫面 |
| B2g | Subtitle 的字型、大小、顏色、描邊。比較層卡片和 desk | 兩者一致 |
| B2h | 同一個 Logo 在卡片、desk、overlay | 相對位置和大小一致。px 是對 1920 寬的畫面寫的，不是在小卡上被放大 |
| B2h2 | 一個很長的 Title、兩行的 Subtitle、一個 Clock，在卡片、desk、Preview、On air、OBS 各看一次 | 只差縮放。換行點、壓扁、描邊、陰影相同。Stage 是 1920×1080 再 CSS scale |
| B2h3 | 瀏覽器開 `/o/{token}`，把視窗拉得很寬或很高（不是 16:9） | 畫面維持 16:9、置中。字級不會只跟著視窗高度變 |
| B2h4 | Logo 和 Title 打開 Outline，在 desk 看 | 框在 desk 小監看上看得清楚。OBS 和 On air 沒有框 |
| B2i | Cue 一句字幕，重新整理 Panel，再 cue Down | Overlay 立刻換句，不必等 30 秒的 poll |
| B3 | 唯一的 Alpha / Dim | Preview、Program、每張層卡、desk、放大的 Program 一起換底 |
| B4 | Studio：切換 Logo 顯示 | 卡片變淡，縮圖還在。Preview 淡出。On air 等 Take。Desk 仍顯示這層。套件變成 Unsaved |
| B5 | Take | On air 追上顯示、排序和套件欄位。Take 不會重寫層的內容 |
| B6 | 虛線卡上選 Logo 再按 +，再選 Subtitle 再按 + | 每種加一張和上方監看一樣寬的卡 |
| B6b | 加 Subtitle，cue 出去，不要 Take | Overlay 立刻換句。這層有 id 之後，layout、Look、style 也不必 Take 就播出 |
| B7 | 兩層 Logo 打開，Take，再開 overlay。關掉一層再 Take | 那層淡出。另一層不眨眼 |
| B8 | Appear = Cut，Take，再切換顯示，再 Take | 整層瞬間切換 |
| B8a | Appear = Fade。Logo Look 在 Color 和 B&W 之間切 | Look 瞬間切。顯示開關仍走 Appear |
| B8b | Package Look = B&W（已 Take）。Layer Look = Color | 卡片、套件監看、OBS 是灰的。Desk 大監看仍是彩色 |
| B9 | Studio 拖曳改排序，再 Take | 沒 Take 之前 On air 和 overlay 不變 |
| B10 | Studio 把 Package Look 設成 B&W，再 Take | Take 之前 On air 仍是彩色 |
| B11 | Subtitle Look = Color，套件是 B&W，Take | 仍然全灰 |
| B12 | Style = Show，不要 Take（層已有 id） | On air 和 overlay 改成 Show。套件不是 Unsaved |
| B13 | 把 Subtitle 複製到 PKG_B | 新的一層，播出是空白 |
| B13a | 複製到這個套件自己 | 新卡在來源後面，名稱以 ` copy` 結尾，顯示開。Desk 打開複本。Studio：Pending 有、On air 等 Take。Direct：大約 0.5 秒後上 OBS。複本有自己的 overlay 網址 |
| B14 | Studio，層已有 id：改 Scale，不要 Take | On air 也變。顯示開關仍要 Take。Scale 不會讓套件變成 Unsaved |
| B15 | Cue = Cut。Cue down | 字幕瞬間換句 |
| B16 | 把視窗縮到手機寬 | Panel 仍是桌面配置。寬度低於大約 1120px 時，套件設定收到滑桿按鈕後面 |
| B17 | 載入大約 2000 句的 `.srt`，有些一句兩行。點中間某一列 | Panel On air 和 overlay 是同一句。兩行算一筆。重新整理後筆數不變 |
| B18 | 連按 cue Down 大約 20 次 | Overlay 最後停在和 Panel 相同的一句 |
| B19 | Subtitle desk 在 1920 寬，再窄於大約 1300 | Place、style、cue、queue 都點得到。放不下時 desk 自己捲。字型有分組。Other 會出現文字框 |
| B20 | 選一個中文字型，句子含中文和 `English 123`，再點 Bold、Italic、Underline、Strikethrough、Gradient | 整句同一個字型。英文數字的字距仍比中文緊。Gradient 多出結束色和角度。描邊仍是單色。關掉 Gradient 回到實色 |

## C — 套件輸出

| # | 做什麼 | 預期 |
|---|---|---|
| C1 | Copy OBS 並打開 | `{origin}/o/{token}`。頁面透明。壞的 token 是空白 |
| C1b | 把這個網址貼到沒有登入的無痕視窗 | 仍看得到播出畫面，不會被送到 `/` |
| C2 | Studio：改 Scale，不要 Take | Overlay 和 On air 改變（層內容是直接播出） |
| C3 | 在 desk 複製這一層的 OBS 網址 | 那個網址只畫這一層 |
| C4 | Overlay 已經開著。Cue Down | Overlay 立刻換句，不必等 30 秒 poll |

## T — 流量

看瀏覽器的 Network。畫面行為必須和上面的列一致。

| # | 做什麼 | 預期 |
|---|---|---|
| T1 | Overlay 開著、兩分鐘不操作 | 大約每 30 秒一次 `livestrap_get_output_state_by_token`。這個計時器不會打 `livestrap_get_output_by_token` |
| T2 | Cue Down 大約 10 次 | Overlay 立刻更新。Poll 仍只打 state RPC。Cue 的 RPC 仍會寫入 |
| T3 | 只改層的名稱（已有 id） | 那一列更新。沒有新的 Realtime broadcast，也沒有整包 output。Overlay 不眨眼 |
| T3b | 改 Scale、anchor、Look 或 style | Overlay 在大約 0.5–1 秒內更新 |
| T4 | Studio：只改套件名稱或 role，再 Take | 沒有 broadcast。改顯示、排序、duration 或 Look 再 Take，overlay 會更新 |
| T5 | 只開套件的 overlay。改層內容 | 套件 overlay 更新。沒有人聽的 layer token 不會 broadcast。再開一個 layer overlay，下一次編輯那個分頁也會更新 |
| T6 | Take 之後看 Network | 不會立刻把 `livestrap_package` 和每一層 `livestrap_layer` 整包重抓。On air 和 layer id 是對的 |
| T7 | 斷網 30 秒再恢復 | Overlay 保持最後的畫面。恢復後用一次完整讀取對齊 |

## W — 滑鼠滾輪

| # | 做什麼 | 預期 |
|---|---|---|
| W1 | Logo desk，滑鼠停在 X 上滾（不必先點） | 每格 0.1。Alt 是 0.01。Shift 是 1。預覽立刻變。Desk 自己不跟著捲 |
| W2 | Scale 往下滾到底 | 停在 0.05。再滾不會寫入 |
| W3 | Subtitle：大小、字距、行距、scale X、scale Y、描邊、陰影距離、半徑，各滾一格 | 步進依序 0.1、0.01、0.05、0.05、0.05、0.01、0.5、0.5。News 會變成 Custom |
| W4 | 字距在 0.104，往上滾一格 | 先對到 0.11，再一格 0.12 |
| W5 | 陰影角度 135，往上滾，經過 360，再從 0 往下滾 | 步進 15（Alt 1、Shift 45）。過 360 回到 0。從 0 往下變成 345 |
| W5b | 先開 Gradient，再滾角度 | 和陰影角度相同的步進與回繞 |
| W6 | Cue 的 ms 往下滾到底 | 停在 50，不會變成 Cut，欄位還在。往上停在 5000 |
| W7 | Cue 的 ms 連續滾大約 2 秒，看 Network | 停手後大約 0.5 秒，一次 `livestrap_layer` 更新加一次 publish |
| W8 | 套件 Appear 的 ms，Studio | 步進 50。OBS 等 Take |
| W9 | 滑鼠停在字型下拉上往下滾 | 依選單順序換字型，含 Default。不會停在 Other。到底就停 |
| W10 | 滑鼠停在 Copy to package 下拉上滾 | 在 Choose 和各個套件之間移動。不會自動複製 |
| W11 | X 被置中的 anchor 忽略（顯示 —） | 滾輪沒有作用 |

## Clock 和 Weather

| # | 做什麼 | 預期 |
|---|---|---|
| K1 | 新增 Clock | Desk 有背景、文字位置、style、時鐘設定。畫面顯示時間，每秒加 1 |
| K2 | 格式 `y年M月d日 HH:mm:ss`，語言 Traditional Chinese | 畫面上有「年」「月」「日」。格式含 EEEE 時有中文星期 |
| K3 | 時區改 Tokyo | 時間改成東京，和香港差 1 小時 |
| K4 | Custom。輸入一個整分的時間。按 Push | 立刻顯示該時間，下一秒加 1。只改輸入、不按 Push，不會上 OBS |
| K5 | 切回 Live | 回到現在時間 |
| K6 | 選一張背景，anchor 和文字不同，再 Clear | 圖和文字各自定位。Clear 後只剩文字 |
| K7 | 新增 Weather。搜尋 Tokyo 並選取 | 一列：溫度、濕度、圖示。選取前預設 Hong Kong 就有資料 |
| K8 | 等到分鐘交界，或把單位改成 Celsius 或 Fahrenheit | alternate 在奇偶分鐘切換 °C / °F。固定單位不切換 |

## Breaking 和 Ticker

| # | 做什麼 | 預期 |
|---|---|---|
| N1 | 新增 Breaking | 背景、queue、每則秒數、fade 或 cut、背景位置、文字位置（高度）、style。兩則範例，每字一行 |
| N2 | 輸入超過 24 字再 Add | 被拒絕。20–24 字可以加入，並標成 Small |
| N3 | 貼三行，其中一行超過 24 字，按 Append | 合法行加入，並指出被跳過的行號。Replace all 會整份換掉。Load .txt 是附加 |
| N4 | 拖曳、上下移、關掉一行、刪一行、Clear all | 順序和開關立刻反映。關掉的行不再輪到。Clear 先問，然後畫面空白 |
| N5 | 多行，看 desk 和 overlay | 每則停「Seconds each」，然後回到第一則。Fade 有交疊。Cut 直接切。只有一行就一直停著 |
| N6 | 刪掉正在畫面上的那一則 | 它把這一檔播完，下一則才接已啟用的行 |
| N7 | 正在播出時，一行用 Next pass 改，另一行用 Apply now | Next pass 等到該則輪到才換。Apply now 若正在播，字立刻換。所有畫面結果相同 |
| N8 | 新增 Ticker。打開左右 fade。內容含 `--` 和 `...` | 文字由右向左，項目之間有空隙。左右邊緣漸隱，底圖不被漸隱。預設 X 0、Y 993.6、寬 1920、高 86.4。`--` 顯示成 `——`，`...` 顯示成 `……` |
| N9 | 刪掉一條還在捲的行 | 它捲出畫面才消失，不會瞬間不見 |
| N10 | 把 Breaking 或 Ticker 關掉再打開 | 不會從第一則重來。Breaking 直接顯示這個時段該播的那則。Ticker 視窗已經排滿而且在跑。Overlay、On air、卡片、desk 是同一格 |
| N11 | Breaking 有底圖，在 desk、`/o/`、OBS 看 | 直排文字在底圖上。字寬不隨字數變 |
| N12 | 在 OBS 把 Ticker 的 Style 大小調大再調小 | 字級和間距跟著變。`/o/` 和 Panel On air 一致，只差縮放 |
| N13 | 同一個 Breaking（每則 4 秒）同時開 OBS、`/o/`、On air、卡片 | 四處同一則，換則的時間差距不超過一次淡入淡出。重新整理其中一個，載入後立刻是同一則 |
| N14 | 同一個 Ticker 開在這四處。把 Panel 分頁藏起來一分鐘 | 位置相同，只差縮放。切回來會跳到大家所在的位置 |
| N15 | Ticker 在跑時刪掉畫面上那則，或改 Speed | 畫面上的字跑完才消失。新進來的字在所有畫面同一位置 |
| N16 | 打開以前是寬 100% 的 Ticker 的 Text place | 仍貼底滿寬，單位是 px：X 0、Y 993.6、寬 1920、高 86.4。沒有 anchor |
| N17 | Width 改 800、X 改 100、Y 改 40 | 文字窗 800×86.4，左緣在 100、上緣在 40。底圖不跟著動 |
| N18 | 方向改 Up。X 先 0 再改負數。兩則，其中一則含 `COVID-19`、`12`、`。，「」` | 直欄左緣就是 X。0 是貼齊左邊，不是置中。每個漢字直立、一格、由下往上。`COVID` 順時針轉 90 度。`-` 和 `12` 直立。`，。` 在格的右上角。`「」` 用直排字形。Height 是看得到的長度。Fade top / bottom 淡的是上下緣，不是底圖 |
| N19 | 套件 Appear 是 Fade。關掉一個正在 Up 的 Ticker | 字繼續往上，同時整層變透明，停住發生在已經看不見之後。Cut 則馬上消失 |
| N20 | 同一個 Up 的 Ticker 開 OBS 和 `/o/` | 兩邊同一格直排，只差縮放。改 Speed 後新進來的字位置一致 |
| N21 | Breaking 一則接近 24 字，下一則只有幾個字 | 兩則字寬相同。長的那則只在垂直方向變扁 |
| N22 | Fade 從長的切到短的 | 短的淡入時已是自己的高度，淡完不會再放大 |
| N23 | Breaking 或往上的 Ticker 播 `測試：「直排（垂直）」A股漲3.5%"Test" (12)` | 每字一格、由上往下。`「（）` 變成 `﹁︵︶﹂`。`3.5` 的小數點保持半形，數字直立。`A` 直立。`Test`、引號、以及 `(12)` 的括號順時針轉 90 度，數字不轉 |

## Title

| # | 做什麼 | 預期 |
|---|---|---|
| U1 | 新增 Title | 四個大 tab：Content、Text style、Item style、Settings。Queue 有一則範例，畫面上還沒有字 |
| U2 | Strap，輸入一句 Headline，Push，把該列打開 | 底部出現白字。關掉時淡出；Appear 是 Cut 則立刻消失 |
| U3 | 依序建 Name super、Credit、Name + source、Name stack、Banner、Locator、Story + locator | 每一種只顯示自己的欄位。Name super 和 Credit 是左右兩個框。Name + source 的 Name 在左上、Title 在下一行且較寬、Source 在右上。Name stack 的 Name 短、Title 長。Story + locator 的 Locator 在右上，Subhead 在下一行且比 Headline 寬。Banner 用 Accent |
| U4 | 同一種 template 開兩列 | 兩列疊在同一個位置。不同 template 可以同時開，各自用自己的位置 |
| U5 | Text style：Primary、Secondary、Accent。把 Primary 加大（px），Accent 改色 | 同一個編輯器，下面三槽對照表即時更新。Size 是 px（vh × 10.8），和輸入值差在 0.1px 以內。Strap 的 Headline、Name super 的 Name、Locator、Story + locator 的 Headline、Live 的 Headline 一起變大。Banner 用 Accent。還沒 Push 的字不會上畫面 |
| U6 | Item style：選一個 template，上傳底圖，把某個字的 anchor 移到別的角落，再 Clear | 底圖和每個字各自定位。Clear 後只剩文字。Outline 的框只在 desk，OBS 沒有。背景的 X、Y 是 px |
| U7 | Name + source 的 Name 打很長，Source 也打很長 | Name 只在自己的框裡變扁。Source 的框不動，太長只壓自己的框，仍靠右 |
| U8 | Live：只改 Headline，不按 Push | 標題右邊仍是上一句播出的字，沒有則是 —。Push 或 Enter 只更新那一欄。Clear 在 Push 左邊，一按就清掉輸入框和播出的字。建議清單仍留著那句。打開 Live 會用 Live 的位置，並關掉 queue 裡正在開的 Story + locator |
| U8b | Live Headline 連 Push 兩句不同的字，再從輸入框選回第一句 | 建議是這個 layer、這一欄最近 Push 過的字（Headline、Subhead、Locator 分開，每欄最多 15，最新在前）。選一句只填進輸入框。複製 layer 或換電腦就沒有這份清單 |
| U9 | 層正在播出時，切換 queue 某一列的開關 | 大約一個來回就上畫面，不是等整包快照。改 Style，或改已經在播的列，仍會發整包 |
| U10 | 把 Title 複製到另一個套件 | Queue 還在。沒有任何一列開著，Live 也是關的 |
| U11 | Item style，Name + source。Source 的 Y 改掉再改回。把 Source 的 Width 改小，Align 改 Center 再改回 Right。Anchor 改到中間那一列 | 兩個字不會互相推動。Width 只改 Source 那塊框。短字依 Align 待在框裡。中間列的 X 或 Y 顯示 —，數字還留著 |
| U12 | Item style 選 Live。改 Headline 的 Width，再打開 Story + locator | Live 的 Width 是新的，Story + locator 仍是原來的。Live 播出用 Live 的框。Queue 的 Story + locator 用自己的框。兩頁都寫明它們是獨立複本。Queue 表單的八個 template tab 沒有 Live |

## P — 版面

用同一個套件前後對照。OBS 的像素必須一致。改內容不必 Take 就出去。Take 只用於結構：加層、刪層、顯示、排序、套件欄位。

| # | 做什麼 | 預期 |
|---|---|---|
| P1 | 寬度 1920，打開含 Logo、Subtitle、Clock、Weather、Breaking、Ticker、Finance、Title 的套件 | 由上到下：監看列（Preview、Take、Program，然後設定）、層的長條（每層一張卡，虛線加層卡一樣高）、然後 desk。沒有側邊選單 |
| P2 | 拖一張卡、切它的開關、打開 Settings | 順序和顯示是結構（Studio 要 Take）。Settings 是 desk 的 tab。卡片上沒有溢位選單 |
| P3 | Logo、Subtitle、Clock、Weather、Breaking、Ticker、Finance 是 Content、Style、Settings。Title 是 Content、Text style、Item style、Settings | 作用中的 tab 和面板連在一起。沒選的比較矮。換層後回到 Content |
| P4 | Content 頁 | 先是 16:9 監看，再是即時控制，再是 queue。沒有 On air 提示條。1920 寬不必整頁捲動 |
| P5 | Style 頁 | Place（anchor、X、Y，有的還有寬高，全部 px），然後共用的 style 編輯器（字級是 px；Logo 會寫它沒有文字樣式），然後這一層自己的進出。Subtitle 和 Breaking 有 Fade、Cut 和 ms，提示寫明這不是 Package Appear |
| P6 | Settings | 名稱、Layer Look、copy to package、這一層的 OBS 網址、Delete layer。套件級的 Copy OBS 和 Delete package 留在監看列 |
| P7 | 換算：字 px = 儲存的 vh × 10.8。X 和寬的 px = 百分比 × 19.2。Y 和高的 px = 百分比 × 10.8。本身就是 px 的 layout 乘 1。打開、切 tab、什麼都不改再回來 | 顯示的是儲存值。沒改就不會寫入。打進去再讀回來，誤差在 0.1px 以內 |
| P8 | 每個 anchor 格都點一次 | 格的位置就是畫面位置。中間那一列或一行的 X 或 Y 顯示 — |
| P9 | Queue 的 template tab、Title 的文字槽、Item style 的 template | 都是小 tab。時區和時鐘格式仍是下拉。Fade、Cut、Align、B I U S 仍是切換 |
| P10 | 寬度大約 960 | 套件設定收到滑桿按鈕後面。長條還在。Tab 折成兩行。層的監看大約 480×270。Content 有 Show monitor / Hide monitor |
| P11 | 把視窗高度縮到 Content 頁放不下，再把寬度縮到 Style 欄位超出 | 整頁不捲。監看列和層的長條留在原位。剩下的高度給 desk，放不下才在 tab 裡捲。大 tab 留在 desk 頂端，不跟內容捲走 |
| P12 | 改 Subtitle、Breaking 或 Ticker 的 style，以及 Clock、Weather、Title 的同一個編輯器。看 News 和 Show 的預設 | 欄位顯示實際播出的有效值（News 5.6vh 是 60.5px），不是空白。改任何一欄，News 或 Show 會變成 Custom |

## Finance

要會員。訪客不能加 Finance。

| # | 做什麼 | 預期 |
|---|---|---|
| F1 | 新增 Finance | Content 頁：Crawl 或 One by one，以及藍籌開關，預設全開。不能輸入名單以外的代號。關掉一檔，捲動條就不再出現它。頂部一條深色橫條由右向左。每格有代號、中文名、現價、箭頭、升跌。預設貼頂滿寬 |
| F2 | 改成 One by one | Place 重置到右下。右邊可以勾指數和匯率。畫面上一次一張紅底卡，再淡到下一張。秒數和 Fade / Cut 只影響這張卡 |
| F3 | Rise 改成 Green up，再改回 Red up | 正數升跌的顏色跟著換。Crawl 和 One by one 同一套 |
| F4 | 斷網，或報價暫時失敗 | 最後一筆數字留在畫面上，不空白。恢復後大約一分鐘內更新。匯率是當天中間價 |
| F5 | 同一個 Crawl 開 OBS 和 `/o/` | 兩邊捲到同一格，只差縮放。改 Speed 後下一格位置一致 |
| F6 | 底部加一層 Ticker，Finance Crawl 留在頂部 | 兩條各捲各的。Ticker 的 queue 和往上方向不受影響 |
| F7 | Style 頁為 Finance 選底圖，改底圖 anchor，再 Clear | 底圖和文字窗分開。有圖時深色條和紅底變透明，字留在上面。Clear 後回到深色條或紅底 |

## CLEANUP

| # | 做什麼 | 預期 |
|---|---|---|
| Z1 | 刪除 PKG_A 和 PKG_B | 清單不再有名稱以 `[TEST]` 開頭的套件 |
