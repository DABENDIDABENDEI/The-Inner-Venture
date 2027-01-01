# 美化

baby機 有**淺色**和**深色**，也可以跟隨系統。預設是「純色」套組：淺色純白、深色純黑，卡片是一塊淺灰或深灰，粉紅只用在強調的地方，背景沒有任何圖案。原本發光的玻璃樣子（藍紫漸層、白字）是其中一個套組，在「美化包」裡選。

使用者可以在兩個地方改外觀：

1. **主畫面編輯模式**：長按主畫面 1 秒，或在電腦按右鍵，圖示會顯示移除按鈕。點一個圖示或組件可以單獨改顏色、圓角、邊框、陰影、圖示、CSS；也可以「套用到全部」。組件的尺寸是拖右下角的把手改，不在這裡。
   - 頁面太矮時組件會一起縮小：`WidgetSlot` 的 `.body` 用 `zoom: var(--widget-zoom)`，`HomeScreen.vue` 的 container query 依頁面高度設定這個值。
2. **桌面上的「美化」App**（`/beautify`，和「設置」是兩個不同的 App）：
   - 主題：淺色／深色／跟隨系統；上面三支小手機是桌面、聊天、其他 App 現在的樣子，點一支再從下面挑美化包，三個地方各用各的。「製作美化包」可以自己選顏色、圖示和桌布，做好的和內建的排在一起。也可以把目前的美化存成主題，或貼上別人分享的主題碼（`BABY1:` 開頭）。
   - 桌布：淺色和深色各一張照片，可以選要不要也放在聊天（預設不放）和其他 App 後面，調模糊和暗度。
   - 圖示：全部圖示和組件的預設樣式。
   - 排版：欄數、圖示大小、間距、Dock、是否顯示名稱。
   - CSS：進階自訂 CSS。
   - 全部點了就生效，沒有儲存按鈕。

## 樣式分層

App 自己的樣式全部放在 CSS layer 裡：

```css
@layer reset, tokens, base, components, features;
```

- `src/ui`、`src/shell` 的元件用 `@layer components { }`。
- `src/features` 的元件用 `@layer features { }`。
- **使用者的 CSS 不在任何 layer 裡**，所以一定會贏，不需要 `!important`。
- App 的原始碼禁止使用 `!important`（`tests/theming.test.ts` 會檢查）。

## 主題變數

在 `src/core/theme/tokens-light.css`、`tokens-dark.css`、`tokens-shape.css`。常用的：

| 變數 | 用途 |
| --- | --- |
| `--text`、`--text-faint`、`--text-glow-soft` | 文字顏色和光暈 |
| `--accent`、`--accent-soft`、`--accent-glow` | 粉色強調色 |
| `--glass-bg`、`--glass-border`、`--glass-shadow` | 玻璃卡片 |
| `--glass-blur` | 浮在內容上面的東西（輸入列、彈窗、抽屜）背後的模糊 |
| `--card-blur` | 卡片背後的模糊，預設沒有。卡片一多手機就會卡，要用請先在手機上試 |
| `--frost-bg`、`--frost-blur` | 整頁背後那片毛玻璃的顏色和模糊（`AppScreen` 加 `frost` 才有，例如聊天設定）；其他套組只模糊、不加顏色 |
| `--veil-bg` | 桌布不模糊、字直接放在上面的頁（聊天列表）蓋的那層色；其他套組不加顏色 |
| `--paper-veil` | 放了桌布照片時，套組那張紙蓋在照片上的濃度（0～1）；玻璃沒有這張紙 |
| `--soft-glow` | 圓按鈕、分頁外圈淡淡的光；`none` 就不畫 |
| `--pill-bg`、`--pill-text`、`--pill-glow` | 主要按鈕 |
| `--ghost-bg`、`--ghost-border` | 次要按鈕 |
| `--row-bg`、`--row-border`、`--hairline` | 列表 |
| `--icon-bg`、`--icon-shadow`、`--radius-icon` | 主畫面圖示 |
| `--wallpaper`、`--wallpaper-beam` | 背景 |
| `--ink-rgb`、`--line-rgb`、`--halo-rgb`、`--well-rgb`、`--shadow-rgb` | 共用色號：墨色（字和細線）、邊線、光暈、凹下去的底、陰影 |
| `--rose-rgb`、`--rose-soft-rgb`、`--lemon-rgb`、`--mint-rgb`、`--lilac-rgb` | 共用色號：日曆標記、提示等小面積的顏色 |
| `--bar-height`、`--bar-button` | 每個畫面最上面標題列的高度，和裡面按鈕的大小（按得到的範圍另外撐到 44px） |
| `--read-bg` | 長時間讀的頁面（空間）的底，要實心，桌布才不會從字後面透出來 |
| `--paper-*-rgb` | 空間的彩色底、小插圖、路人頭像用的四個粉彩色 |
| `--tint-fill`、`--lemon-under` | 粉彩色大面積鋪底時的濃度（深色主題要淡，才不會刺眼）；黃色墊在下面的底色，直接鋪在藍底上會變灰 |
| `--ok`、`--danger`、`--control`、`--field-border`、`--unread-bg` | 成功、錯誤、滑桿、輸入框邊、未讀底色 |
| `--piece-one-rgb`、`--piece-two-rgb`、`--piece-dark-rgb`、`--piece-light-rgb`、`--piece-face` | 棋子：先手、後手、黑、白、棋面。棋盤本身用卡片底色和 `--ink-rgb` |
| `--pen-ink`、`--pen-red`、`--pen-orange`、`--pen-green`、`--pen-blue`、`--pen-paper` | 你畫我猜的畫紙和筆色；送給模型看的圖也用這幾個顏色 |
| `--code-bg`、`--code-text`、`--blocked-*` | 寫 CSS 的框、短信已拉黑的場景 |
| `--his-*`（`core/theme/tokens-his.css`） | 角色手機：天空、遠近的景、強調色、紙和氣泡。加上 `data-tone="dusk\|mist\|moss\|sand\|rose\|ink"` 就換一種配色 |
| `--font-serif`、`--weight-thin`、`--weight-light`、`--weight-regular` | 字型 |
| `--sheet-*`、`--ink-*`、`--tape-*`、`--stick-*`、`--book-*`、`--envelope-*`、`--wax-rgb` | 日記和信件的紙、墨水、紙膠帶、貼紙、封面、信封（`core/theme/tokens-sheet.css`）。紙是真的顏色，不跟著深淺色變 |
| `--w-*`、`--tint*`、`--scene-*`（`core/theme/tokens-packet.css`） | 紅包、轉帳、禮物的包裝，和拆開時的全螢幕底。東西本身的顏色，不跟著深淺色和套組變。外層加 `data-wrap="cloth\|star\|stamp\|comic\|night"` 換一款，加 `data-tint="red\|transfer\|gift"` 換成那一種的主色 |
| `--font-round` | 布章和標籤的粗圓體：中文是昭源環方，數字和英文是 Fredoka。用到的畫面呼叫 `core/paper` 的 `loadRound()` 才會下載 |
| `--purse`、`--purse-ink`、`--purse-seam` | 錢包上面那張餘額卡的布料、字、縫線，每個套組在自己的 css 換成自己的顏色 |
| `--bubble-border`、`--composer-border` | 氣泡和輸入框的邊。氣泡和 `--pack-paper` 太接近的套組一定要有邊，否則對方說的話看起來只有字 |
| `--hand-neat`、`--hand-round`、`--hand-loose` | 三種筆跡的字型 |
| `--ui-zoom` | 介面大小。設定裡選「小／中／大」時 `<html data-size>` 會是 `small`／`medium`／`large`，整個畫面（含彈窗、鎖屏）依這個比例縮放 |

「玻璃」套組的主畫面是平面底色加發光外框：`[data-look='glass']` 會把 `--glass-*`、`--icon-*` 換成 `--row-bg` 底色，只留外框的光，裡面不發光。要改主畫面的卡片，請寫在 `[data-screen='home']` 上，寫在 `:root` 只會影響其他地方。面板裡的主畫面預覽加 `:data-look="deskPack"` 就會套同一組值。

漸層不要用紫色配粉色（`tests/theming.test.ts` 會檢查）。

有對話氣泡的頁面，底用 `--pack-paper`，不要用 `--read-bg`：那是卡片色，有些套組和對方的氣泡同色。

共用色號只寫 R G B 三個數字，要半透明就在用的地方加：`rgb(var(--ink-rgb) / 0.2)`。改一個色號，所有深淺會一起變。

### 美化包（套組）

「美化 → 主題」替三個地方各挑一套：`home` 桌面（含鎖屏）、`chat` 聊天、`apps` 其他 App（含設定）。存在 `home.packs`，程式裡是 `picks`；桌面另外有 `icons`（僅更換圖示，底色和組件用純色）。預設都是 `BASE_PACK`（純色，`plain.css`）。

- 現在在哪裡由 `usePlace()` 判斷，`ShellRoot` 把那一套放在最外層的 `data-look`（玻璃不放），桌布和手機瀏覽器上下兩條的顏色跟著換。要知道某個地方用哪一套就用 `packAt(place)`，桌面用 `usePack()` 的 `deskPack`。
- 背景不放圖案，只有底色（`--pack-paper`）或使用者的照片。底色是漸層時（夢核），另外給 `--page-color` 一個單色，手機瀏覽器上下兩條才有顏色。
- `packs/MiniPhone.vue` 是美化頁那些小手機示意圖，顏色直接用套組的變數，加新的一套不用另外畫。
- 舊版只有一套加範圍（`home.pack`、`home.packScope`），由 `readPicks()` 換成現在的樣子；舊主題碼沒有分開記聊天，套用時聊天不動。

- 內建的有純色、發光玻璃、果醬餅乾、剪紙色塊、鋼筆線稿、毛絨夾、夢核、秀氣版、蠟筆靜物、墨與印章、樓下小屋。
- 外殼把清單、現在用在哪裡、換一套的方法登記在 `lookShelf`（`src/core/theme/shelf.ts`，外殼那邊是 `packs/shelf.ts`）。應用商城的展示和聊天裡角色替使用者換（`features/store/chat.ts`、`agent.ts`）都從這裡拿，功能不用依賴外殼。加新的一套不用改這幾個地方，只要在語言檔 `store.looks.lines` 補一句介紹。

### 用程式畫的圖

剪紙色塊、鋼筆線稿、夢核、秀氣版、蠟筆靜物、墨與印章、樓下小屋的圖（圖示、`-decor` 小裝飾）是 `scripts/art/<套組>.mjs` 畫的，不要直接改 SVG：改腳本再跑 `node scripts/art/<套組>.mjs`，會重寫 `src/shell/packs/art/` 裡同名的資料夾。共用的筆觸、亂數和存檔在 `scripts/art/lib.mjs`。每張圖的亂數由檔名決定，只改一張不會動到別張。

畫新圖示時：

- 不要在東西上加臉（毛絨夾、小動物除外），畫那件東西本身。
- 每一套有自己的材質：剪紙、鋼筆排線、玻璃、琺瑯、油畫棒、印章、等距模型。同一個 App 在不同套裡盡量畫不同的東西（例如「提示詞」是燈泡、蠟燭、檯燈、燈籠、路燈），不要只換顏色。
- 縮到 47px 還要看得出是什麼。
- 直的或橫的線段不能用漸層描邊（寬或高是 0 就不會畫），改成長方形；有濾鏡的圖把 `filterUnits` 設成 `userSpaceOnUse`，邊緣才不會被切掉。

設定頁最上面那張卡的插圖和「提示詞」「世界書」兩個捷徑的圖示是 `node scripts/art/settings.mjs` 畫的，會重寫 `src/shell/components/settings/art/` 裡的 SVG。最上面那張圖沒有底色，天空、縫線和按鈕字的顏色是 `settings/tokens.css` 的 `--banner-*`。

- `art/<套組>/`：App 圖示和可以自由換上去的小圖，100×100，在 48px 大小也要看得出是什麼。
- `art/<套組>-decor/`：組件外的裝飾，`mascot` 是時鐘旁邊的圖。
- `art/<套組>-faces/`：還沒放圖時的頭像和音樂封面，會嵌進樣式檔，每張小於 4 KB。

這幾套畫得比較細，圖示不嵌進主程式，用到才下載（`packs.ts` 的 `rich`）。

### 自製的美化包

使用者在 `/beautify/pack/new` 自己做，`/beautify/pack/<編號>` 編輯。編號是 `my-` 加 32 個十六進位字，和內建的套組一樣可以放進 `picks`、`data-look`、組件風格。

- 資料在 IndexedDB 的 `my_packs` 表（`packs/mine.ts`），圖示和桌布的圖片存在同一個資料庫，照張數計算，備份會一起帶走。
- 使用者只選七個顏色（背景、文字、卡片、按鈕、強調色、兩種氣泡），其他變數由 `packs/palette.ts` 的 `paletteVars()` 算出來；深色沒有自己選時用 `darkOf()` 從淺色的算。變數寫進 `<style id="baby-my-packs">`，放在 `tokens` layer，沒寫到的（圓角、光暈）用 `plain.css`。在 `plain.css` 的深色那段加新變數時，`paletteVars()` 也要給，`mine.test.ts` 會檢查。
- 拿圖示用 `iconIn(pack, key)`，不要直接用 `artOf()`：自製的圖示可能是內建的圖、線條圖示或上傳的圖片。
- 後面是桌布照片時，手機外框有 `data-photo`。自己畫了背景的畫面（例如今日計劃的時鐘）寫 `[data-photo] .名稱 { display: none; }` 讓照片露出來。
- 桌布照片用 `photoAt(place)`：美化包自己帶的優先，沒有才用「桌布」分頁選的。要不要顯示在聊天和其他 App 仍看「桌布」分頁的開關。
- 找不到的編號（刪掉了，或主題碼是別人的）由 `known()` 換成純色。

加一套內建的要做：

1. `art/<套組>/` 放 SVG，檔名是功能 id（外殼的 App 是 `settings`、`beautify`）；沒畫到的 App 會用線條圖示。其他檔名就是可以自由換上去的小圖。
2. 複製 `cookie.css` 改成 `<套組>.css`，並在 `setup.ts` 引入。最上面兩段是白天和夜間的整套變數，同時管桌面（`[data-look='<套組>']`）和 App 裡面（`[data-look='<套組>'] [data-screen][data-feature]`），把每個值換掉就好。下面的 `[data-pack='<套組>'][data-feature='…']` 是每種組件自己的顏色。
3. 設定頁會自動跟著變（`app.css` 把這些變數對應過去），不用另外寫。
4. `packs.ts` 的 `PACKS`、`ART_SETS` 加上名字，`PAPERS` 填白天和夜間的底色（給預覽用，要和 css 一樣），語言檔 `shell.packs` 補名稱、`store.looks.lines` 補一句介紹；組件外的小裝飾寫在 `PackDecor.vue`。
5. 圖是透明底、想要彩色底板時，在 `packs.ts` 的 `TONES` 填每張圖的顏色，色號在 `tile.css`。還沒放圖時的預設圖可以用變數換掉：頭像 `--avatar-1`～`--avatar-6`、音樂封面 `--cover-1`～`--cover-8`、照片牆和空間封面 `--photo-1`～`--photo-6`（邊框 `--photo-border`）。變數裡用到的圖要小於 4 KB，打包時才會直接嵌進樣式檔；太大的圖會用相對路徑，從變數裡讀不到。

### 圖示的質感和透明度

「圖示」分頁可以選圖示質感（預設、平面、水滴、霧面）和透明度，全部一起改或單獨改一個都行。值存在 `ItemStyle` 的 `mat`、`fade`，由 `tileAttrs()` 變成底板上的 `data-mat`、`data-plate` 和 `opacity`，樣子寫在 `src/shell/packs/tile.css`。要加新質感：`MATERIALS` 加名字、`tile.css` 加一段、語言檔 `shell.edit.mats` 補文字。

選了哪一套存在 `home.pack`；每個項目自己的名字、圖示和組件風格存在 `home.styles`（`name`、`art`、`pack`）。圖都要是自己畫的或授權允許的。

元件裡不要寫死顏色，一律用變數；`tests/theming.test.ts` 會擋。真的需要新顏色，就在 `tokens-shape.css` 加一個變數（設定頁的加在 `src/shell/components/settings/tokens.css`）。這樣使用者改一個變數就能換整套顏色：

```css
:root[data-theme='dark'] { --accent: #B8F0FF; }
```

套組的變數定在畫面上，本來會蓋過 `:root`；`userCss.ts` 會把使用者寫在 `:root` 的變數在畫面裡再寫一次，所以照上面寫就有效（玻璃除外，見上面）。

### 聊天裝扮

聊天室的排法照 QQ：頭像在外側、氣泡在旁邊、隔五分鐘才放一次時間、底部是輸入框加一排按鈕，表情和「＋」在按鈕下面展開。氣泡、頭像框、背景、字體大小是「裝扮」，和套組分開，程式在 `src/features/chat/looks/`。使用者從聊天資訊或「＋」進去挑，保存時選只有這段對話或所有對話（存在 `chat_looks`，`all` 那份給所有對話共用）。

加一款：

- **頭像框**：把圖（SVG、PNG、WebP、GIF，透明底）放進 `looks/frames/`，檔名就是 id，畫面會自己多一格。畫布 120×120，頭像是正中間半徑 40 的圓，裝飾畫在圓外面（可以蓋到一點邊）。語言檔 `look.frames` 補名字。
- **氣泡**：`looks/index.ts` 的 `BUBBLES` 加 id，`bubbles.css` 加一段 `[data-bubble='id'] [data-part='bubble']`，語言檔 `look.bubbles` 補名字。文字顏色用 `--skin-text` 自己定，日夜都要看得清楚；小裝飾用 `::before`／`::after`，圖放 `looks/stickers/`，用 `--far-left`、`--far-right` 靠在離頭像遠的那一側。邊框比 1px 粗時設 `--bubble-line`、上下要多留空時設 `--bubble-pad`，單行的高度才會對齊頭像。
- **自訂**（id 是 `mine`）：使用者自己的圖和顏色，存在 `ChatLook` 的 `myFrame`、`myBubble`，你和他各一份。GIF 存原檔才會動（`prepareImage` 的 `gif`），其他圖都轉成 WebP。欄位、範圍和預設值在 `looks/mine.ts`，編輯介面是 `LookMine.vue`。氣泡的圖可以放在角落當貼圖，或整張當底（`border-image` 九宮格，四個角不變形）。要加新的調整項目：`mine.ts` 加欄位和範圍、`tidyBubble` 補預設，`bubbleVars` 變成 CSS 變數，再在 `bubbles.css` 用。
- **背景**：`BACKDROPS` 加 id，`backdrops.css` 加一段，語言檔 `look.backdrops` 補名字。
- **新的種類**（例如輸入列、進場動畫）：`ChatLook` 加欄位，`tidyLook` 補預設值，舊資料不用轉換。

`tests` 會檢查每一款都有名字和樣子。預設氣泡和素色背景跟著套組走；玻璃套組的顏色是 `--room-*`（在 `tokens-light.css`、`tokens-dark.css`），其他套組用自己的 `--bubble-*`、`--pack-paper`。

使用者的 CSS 可以用 `[data-part='chat-row'][data-side='me']`（你的那一列）、`[data-part='chat-face']`（頭像）、`[data-part='chat-backdrop']`（背景）、`[data-screen='chat-list'] [data-part='list-row']`（列表的每一列，置頂的多一個 `data-pinned`）、`[data-part='chat-status']`（名字下面那行，回覆時是 `[data-state='typing']`）選到。

## 掛鉤（給使用者 CSS 用的選擇器）

這些名稱是公開介面，改名時舊名稱至少保留一個大版本。清單在 `src/core/theme/hooks.ts`。

| 屬性 | 例子 | 意思 |
| --- | --- | --- |
| `data-screen` | `[data-screen="music-player"]` | 哪個畫面 |
| `data-feature` | `[data-feature="chat"]` | 哪個功能 |
| `data-part` | `[data-part="glass-card"]` | 哪種零件 |
| `data-role` | `[data-role="user"]` | 聊天泡泡是誰說的 |
| `data-state` | `[data-state="active"]` | 狀態（開／關、選中、未讀……） |
| `data-home-key` | `[data-home-key="app:music"]`、`[data-home-key="widget:music/now-playing"]` | 主畫面上的某一格 |

公開的 `data-part`：app-icon、app-label、dock、dock-item、page-dots、widget、wallpaper、clock、date-line、glass-card、top-bar、button、list-row、switch、input、sheet、dialog、bubble、empty、loading、error、toast、tabs、badge、avatar、chat-row、chat-face、chat-backdrop。

例子：

```css
/* 讓他的聊天泡泡變成奶油色 */
[data-feature='chat'] [data-part='bubble'][data-role='char'] { background: #FFF4E0; color: #6B4E3D; }

/* 隱藏主畫面圖示的名稱 */
[data-part='app-label'] { display: none; }
```

## 安全模式

CSS 寫壞、看不到按鈕時：**長按螢幕左下角 3 秒**，會切換安全模式，暫停所有自訂 CSS。每次儲存 CSS 都會留一份上一版，可以在 CSS 分頁還原。

儲存前會先清理（`src/shell/customize/styleModel.ts`）：

- 整頁的進階 CSS（`sanitizeSheet`）：拿掉 `@import` 和 `</style>`，其他照原樣，寫壞了靠安全模式救回來。
- 單一圖示或組件的 CSS（`sanitizeDecls`）：另外拿掉 `url(` 和 `expression(`，只留宣告。

## 加一款紅包和禮物的包裝

1. `features/wallet/types.ts` 的 `WRAPS` 加一個名稱，語言檔 `wallet.wrap` 加顯示的名字。
2. `core/theme/tokens-packet.css` 加一段 `[data-wrap='名稱']`：外框、紙、縫線（`--w-edge-dash` 決定是虛線、圓點還是實線）、三種東西的主色和按鈕色。沒寫的用共用的那一段。按鈕上的字和金額對底色的對比要有 4.5 以上。
3. `features/wallet/components/art/`：`shapes.ts` 加小紅包（`POUCH`）和大紅包（`BIG`）的形狀；`SealArt`、`MoneyArt`、`PageTop`、`ClaspArt`、`GiftBox`、`ClothFill` 各補一段。少了哪一個，型別檢查會提醒 `shapes.ts` 和 `ClothFill`，其他的會用預設那段。
4. `features/wallet/logic/wraps.ts` 的 `WORDS` 加角色會怎麼寫這個名字，再把它加進三段提示詞（`payGuide`、`payGroup`、`giftGuide`）。
