# 架構

baby機 是一支「手機裡的手機」：一個桌面（主畫面）加上很多個小 App。每個小 App 都是一個**功能模組**，可以單獨開關、拿掉，不會影響其他功能。

## 技術

| 用途 | 用的東西 | 目前狀態 |
| --- | --- | --- |
| 介面 | Vue 3 + TypeScript + Vite | 已使用 |
| 狀態 | Vue 的 `ref`／`reactive`（之後需要時再用 Pinia） | Pinia 已安裝，還沒用到 |
| 路由 | Vue Router（hash 模式） | 已使用 |
| 語言 | vue-i18n；簡體是主要語言，繁體用 OpenCC 產生，英文手寫 | 已使用 |
| AI | `src/core/ai`：API 配置（`profiles`、`activeProfile`、`aiReady`）、拉模型清單、測試連線、`chat()` 送出對話（串流、停止、錯誤分類）；Claude 走 `/messages`，其他走 OpenAI 相容格式 | 已使用 |
| 本機資料庫 | IndexedDB | 對話、短信、角色卡、世界書、提示詞、使用者身分、隨筆、照片、空間、日曆標記和計劃、天氣快取（不備份）、角色手機，和相關圖片。設定存在 localStorage |
| 原生 App | Capacitor | **還沒接** |
| 測試 | Vitest + jsdom；截圖用 Playwright | 已使用 |

## 資料夾

```
src/
  core/       基礎服務：feature（功能註冊）、i18n、storage、theme、events、platform、paper（紙張和筆跡）
  ui/         共用元件（玻璃卡片、按鈕、列表列、抽屜、彈窗、聊天泡泡……）
  shell/      外殼：主畫面、編輯模式、美化、設定、路由
  features/   每個功能一個資料夾，registry.ts 是功能清單
scripts/      產生繁體語言檔、截圖
tests/        跨模組的規則測試（語言檔、註冊表、美化掛鉤）
docs/         這些文件
```

## 分層規則（ESLint 會擋）

依賴只能往下：

```
features  ─┐
shell     ─┼─>  ui  ─>  core
           └──────────>  core
```

- `core` 不能 import `ui`、`shell`、`features`。
- `ui` 不能 import `shell`、`features`。
- `shell` 只能透過 `src/features/registry.ts` 認識功能。
- **功能之間不能互相 import**。要合作的話用：
  - 事件（`@/core/events` 的 `on`／`emit`）。他做好了一樣東西要拿給你（寫好的日記、一封信），發 `companion:tell`：話已經寫好，直接存進聊天，不再用 API；想讓角色主動提起剛發生的事，發 `companion:cue`（`characterId`、`about` 寫給他看的一段話、`sure` 你正等著他反應、`topic` 是哪一項 `knows`，使用者關掉那一項就不說、`chatId` 有寫就是在那個群裡由成員接話），要不要說、多久說一次由「對話」決定；和某位角色的紀念日當天會發一次 `companion:day`（`characterId`、`n` 第幾天），想在那天做點什麼的功能自己聽；
  - 共用角色摘要和使用範圍（`@/core/identity`）；
  - 路由跳轉（`featureRoute('music', 'player')`）；
  - manifest 裡的 `chat`（和聊天的關聯，見下面）、`links`、`tools`。
- 只能 import `@/core/<服務>`，不能直接 import 服務裡面的檔案。

## 大小限制（ESLint 會擋）

- 一個檔案最多 300 行（不算空行和註解）。
- 一個函式最多 50 行。
- `.vue` 的 `<template>`、`<script>`、`<style>` 各最多 150 行。

超過就拆成元件（`components/`）、組合式函式（`composables/`）或純邏輯（`logic/`）。

## 聊天、角色卡、世界書怎麼連在一起

```
角色卡（character）◄── characterId ── 對話 ──► 身分（persona）、提示詞組
   ▲                              ▲
   └── 書上的「指定角色」 ─ 世界書 ─ 書上的「指定對話」

送出一句話：contextFor(對話) → assemblePrompt → fitLines（太長先丟最舊的聊天記錄）→ chat()
```

- **角色卡是源頭**。對話只記 `characterId`，名字、頭像、人設都在讀出時現查，改了卡，所有對話馬上跟著變。備註名（`nickname`）只影響顯示，`{{char}}` 一律用卡片本名。
- **世界書的範圍只記在書上**。角色卡頁和聊天設定頁都是讀同一份 `Binding`，沒有第二份名單要同步。角色卡頁的開關是直接改書。
- **對話**另外記：你在這裡是誰（`personaId`，開始聊時記下）、哪組提示詞（`presetId`，沒選就跟著目前使用中的）、他記得的事（`memory`）、他怎麼看你們（`bond`，他自己寫，換了說法時舊的收進 `past`）、你們的小本子（`notes`）、App 關聯開關（`links`）。
- **組裝預覽和真的送出是同一份**（`loadPromptContext`／`contextFor`）。其他 App 要讓角色說話時用 `speakAs(characterId, 要他做什麼)`，會帶上人設、世界書和最近的聊天；手上已經有某段對話時用 `askAs(對話, 要他做什麼)`。兩個都固定用線上那種提示詞組，互動模式的敘述不會跑到留言裡。
- **他是誰**（`companionFor(place)`）：日曆、番茄鐘、音樂、空間、他的手機這些只有一個「他」的地方，沒有全域的主角，每個地方各記各的：在那裡選過的 → 最近聊天的那位 → 第一張卡。在畫面上點他的頭像就能換（`CompanionSheet` 選了會自己記住）。
- **我是誰**（`meFor({ personaId, characterId })`）：這段對話記的身分 → 上次和這位角色聊時的身分 → 「現在的我」。和某位角色有關的地方一律用 `meFor`，這樣他永遠面對他認識的那個你；和角色無關的（空間主頁、我的日曆）才用 `getMe()`。
  - 在聊天室換身分（`IdentitySheet` ＋ `switchMe`）只改那段對話；在使用者頁或空間換的是「現在的我」（`setMe`），不會動到已經開始的對話。
  - 動態和留言會存 `personaId`。用別的身分發的，不會出現在他的「近況」裡；真的請他來看時，提示詞會說明那是另一個人。
- **回覆建議**（`features/chat/logic/ideas.ts`）：替你想接下來可以回什麼。設定是 `chat.ideas`（所有對話共用）：自動＋主 API 時，`askReply` 的 `also` 在最後多交代一句，角色把建議寫在 `<options>` 裡跟著同一次輸出回來；自動＋備用 API 時，等他回完再用 `askOnce(…, { profile })` 另外問一次；手動和「換一批」都是另外問。結果存在對話的 `ideas`，`for` 是當時最後一則訊息，之後又有人說話就過期。`also` 那段和「AI 主動發言」一樣，不在提示詞預覽裡。
- **備用 API**（`api.backup`）：從現有配置挑一組，用 `profileFor('backup')` 拿，沒設定好時自動用主要的。
- 回覆在 `features/chat/logic/engine.ts` 裡跑，不綁畫面：離開聊天室也會寫完，沒在看時加未讀並提醒。寫入對話後會發 `chat:changed`，開著的畫面自己重讀。
- 短信的收發在 `features/sms/logic/engine.ts`，寫什麼在 `logic/voice.ts`，做法和聊天一樣。在對話裡拉黑時，聊天只發 `chat:blocked`，短信在背景（`logic/background.ts`）聽到後請角色改發短信，兩個功能互不認識；短信停用時就只是擋住。用 `node scripts/sms-check.mjs <dev 網址>` 檢查整條路。
- 四種棋在 `features/games/logic/boards/`，每種一個檔案，照 `Rules` 寫好開局、走法、勝負和電腦用的評分就能下；畫面（`BoardView`）、存檔、悔棋、重複局面都是共用的。棋局只存走過的每一步，局面用 `replay` 從頭走一遍。要加新的棋：加一個規則檔、登記到 `rules.ts`、在 `BoardArt` 畫棋盤、補語言檔的名稱和規則。
- 有沒有真的問 AI 只看 `aiReady`（選好的配置有端點、模型和密鑰），和「假資料模式」無關。沒設定時聊天用示範句子，畫面會說明。

### 功能和聊天的關聯（manifest 的 `chat`）

每個功能在自己的 `chat.ts` 宣告，聊天收集所有開著的功能，不需要認識它們：

| 欄位 | 用途 | 目前有的 |
| --- | --- | --- |
| `knows` | AI 可取得的資訊，放進提示詞的「近況」 | 對話（陪伴第幾天、角色狀態、拉黑記錄、群聊內容）、短信（最近的短信）、日曆（心情、待辦、經期、節日）、天氣（所在地現在和這兩天）、音樂（正在聽）、隨筆、空間（最近動態）、錢包（你們之間的紅包和禮物） |
| `shares` | 聊天「＋」裡可以挑來分享的東西 | 歌曲、隨筆、照片、收到的禮物 |
| `actions` | 他能做的事：回覆裡寫 `<tag>內容</tag>` 就執行，並從氣泡裡拿掉 | 改狀態、改心情、改關係、記小本子、拍一拍、改群名和群暱稱、發短信、發動態、寫備忘錄、發紅包和轉帳、送禮物、收下或退回；幫使用者更新日曆、記經期、記心情、換天氣城市（這幾項短信裡也能做，會告訴他現在記了什麼和最近做過什麼，一樣的不會再改） |
| `sheets` | 聊天「⊕」裡的一格，打開功能自己的抽屜 | 錢包（紅包禮物） |
| `cards` | 功能自己畫的聊天卡片，狀態存在功能裡 | 錢包（紅包、轉帳單、禮物） |

**群聊**走同一套：`core/prompt/group.ts` 組提示詞（每位成員的角色卡、各自的私聊、每句前面寫名字），模型一次寫完所有人的話，`features/chat/logic/turns.ts` 拆成誰說了什麼，標記算在說話的那位身上，執行動作時 `ctx.characterId` 就是他。只和一位角色有關的 `knows` 標 `solo: true`，群裡就不會出現；動作要在群裡也能做，寫 `anywhere` 或 `group: 'also'`，只有群裡才有的寫 `only`，不想出現在群裡的寫 `never`。

動作想在對話裡多放一則（分享卡、拍一拍這種小字），用 `ctx.post?.({ share })` 或 `ctx.post?.({ event })`：會和這次回覆算同一次，重新生成時一起換掉。

**Agent 模式**（`core/agent`）讓角色在一次回覆裡用好幾次工具。工具寫在各功能 manifest 的 `tools`，聊天不認得它們：

- `tools.ts`：收集開著的功能的工具、每個的權限（自動／先詢問／停用）、最多問幾次。`about` 指到自己的 `knows`、`instead` 指到自己的 `actions`，使用者關掉那一項時工具也跟著不給；`instead` 的動作在 Agent 模式下改用工具做，提示詞裡就不教標記寫法。
- `protocol.ts`：模型怎麼說「我要用這個工具」（文字標記 `<call tool="…">{…}</call>`）。不靠各家的 function calling，所以哪個中轉、哪個模型都能用；以後要接原生的，只換這個檔案。
- `run.ts`：迴圈。問 → 做 → 把結果交回去 → 再問。處理重複、少參數、逾時、出錯、等你同意、停止；最後一次不能再用工具，要直接說結果。它不認得聊天，別的功能要「請 AI 分幾步做完一件事」也可以直接用 `runAgent`。
- 聊天這邊的接法在 `features/chat/logic/agent.ts`（誰在說話、最近做過什麼、等你同意），步驟存在訊息的 `steps`。

**通知**（`core/notify`）：系統通知。`notify()` 沒開就什麼都不做；`reachable()` 是使用者現在收不收得到（畫面開著，或在背景但有開系統通知），角色在背景主動說話前先看這個。平台的差別在 `core/platform` 的 `notify`。

**聲音**（`core/voice`）不認得角色和聊天，只負責念字和聽字：

- `engines/`：一個檔案一種語音服務（內建、OpenAI 相容、MiniMax），做的事只有列出聲音、把一句話變成聲音檔。要接新的服務，加一個檔案、在 `engines/index.ts` 登記，設定頁和角色的聲音清單就會出現。
- `ears/`：聽使用者說話（瀏覽器、API），加新的做法一樣。
- `say(text, { who, id })` 照那位角色的聲音念，同時只念一句；線上服務做好的聲音用 `clips.ts` 存在這台裝置，重複聽不用再花錢。`text.ts` 拿掉動作和表情，把一整段切成一句一句，才能邊寫邊念。
- 手機瀏覽器要點過畫面才能出聲，點「接聽」「播放」這些按鈕時先呼叫 `unlockVoice()`。

外殼的來電卡（`ui/call.ts` 的 `showCall`）也不認得聊天，之後別的功能要顯示來電一樣用它。

每一項都能在聊天設定按對話開關。私密的（經期、隨筆、待辦）`defaultOn` 要是 `false`。範例資料不要當成使用者真的說過的事送出去。要連網才拿得到的（天氣）要自己限時，慢了就用存著的，不要讓聊天等；定位得到的位置只說天氣，不說在哪裡。

### 角色卡檔案

`features/character/logic/`：`png.ts` 讀寫 PNG 的文字區塊，`stCard.ts` 轉換通用的 V1／V2／V3 格式，`cardFile.ts` 把兩個接起來。內嵌的世界書由 `features/worldbook/logic/cardBook.ts` 轉成一本綁定他的書；「指定深度的提示」變成一條固定生效的條目。次要關鍵字和寫成 `/…/i` 的正則一起帶入；沒有對應的欄位（群組、延遲）不帶入。

## 資料：假資料和真資料

每個功能在 `data/repo.ts` 定義資料介面，再寫 `data/mock.ts`（假資料）。之後寫 `data/real.ts`（真資料）。

- 畫面一律用 `useRepoQuery(featureId, (repo) => repo.xxx())` 或 `loadRepo(featureId)` 拿資料，不直接 import mock。
- 設定 →「開發者」裡的**假資料模式**打開時，所有功能都用 mock；關掉時有 real 的功能用 real，沒有的還是用 mock。
- `useRepoQuery` 的 `data` 是 `shallowRef`：要更新畫面時換一份新物件（`data.value = { ...data.value, list: [...] }`），不要直接 push。

### 新功能怎麼共用角色和圖片

- 角色卡 App 保管角色原始資料。用 `listCharacters()` 取得 ID、名字、漸層色號和頭像 ID。用 `resolveIdentity(contact, cards)` 顯示聯絡人，只有明確的 `characterId` 會跟隨角色卡。聯絡人可另設暱稱或頭像。群聊不從成員推算角色：群也是一段對話，差別是有 `members`、沒有 `characterId`（`features/chat/data/groups.ts`）。
- 功能自己保存 `Binding`。世界書只在書上記錄使用範圍，可選全部對話、角色 ID 列表或對話 ID 列表。角色卡不用反向登記。停用功能或刪除角色時，找不到的 ID 保留為不可用，空列表不匹配任何對話。
- 以 `WorldbookRepo.entriesFor(chat)` 取得可用條目。它會查對話綁定的角色，檢查範圍、書與條目開關。關鍵字和常駐條目的挑選由 `@/core/prompt` 負責。封面不參與篩選。
- 有保存的功能都從範例資料起步，編輯結果透過 `@/core/storage` 的 `collection` 保存在 IndexedDB。新功能若直接持有一張圖，傳入取得圖片 ID 的函式，讓資料和圖片在同一筆交易寫入。只跟隨角色頭像時存角色 ID，讀取時才取最新頭像。
- `ImagePicker` 暫存選圖，離開時釋放預覽。每張圖片在每個使用它的集合只計一次，最後一個集合移除圖片時才刪除。備份會連同圖片一起帶走（見 [backup.md](backup.md)）。
- 用 `node scripts/worldbook-check.mjs http://localhost:5173/` 驗證建立、換圖、解除綁定、刪除及重載。執行環境與 mobile-check 相同。

### 世界書條目與提示詞組裝

- `loadPromptContext(chatId)` 載入選定對話、角色卡、使用者、提示詞組和適用的世界書條目。`assemblePrompt(ctx)` 回傳依序排列的 `messages`、附來源的 `lines` 和各條目判定 `decisions`。
- 提示詞的接口只有兩種，都寫在功能 manifest 的 `prompts`：
  - **聊天裡的一段**（`slots`）：寫成 `{{名字}}`。核心的（`char`、`char_card`、`memory`……）和各功能的（例如聊天的 `bond`、`notes`）合成一份清單，見 `core/prompt/slots.ts`。編輯畫面的按鈕、組裝、自動補上、組裝預覽都讀這一份。
  - **一件事的提示詞**（`texts`）：總結、想一想、留言、發動態……內文在語言檔，用 `wording(key, 變數)` 拿（`core/wording`）。使用者在提示詞 App 的「每件事的提示詞」改過就用改過的，存在設定 `prompts.texts`。`actions` 的 `guide` 會自動列進去。
- 整組都沒寫到的接口會自動補在 `place` 的位置；寫了但把那段關掉就不送。寫在 `{{history}}` 後面的區塊會排在聊天記錄之後。
- 內建兩組：**線上**（`mode: 'online'`，傳訊息，一行一個氣泡）和**互動模式**（`mode: 'interact'`，在同一個地方、用敘述寫，整段放在一個氣泡）。內容在 `features/prompts/data/builtin.ts`。改內建內容時，把改之前的 `fingerprint` 加進 `OLD`，沒動過的人會自動換新，改過的人留著自己的。
- `tests/prompts.test.ts` 檢查接口有沒有對齊：名字不重複、都有顯示名稱、內建兩組都放好了、變數和登記的一致、功能裡問 AI 的地方都用 `wording()`。
- `entrySettings` 讀取舊條目時自動補預設值。預設在第一個啟用的 `{{worldbook}}` 插入。如果沒有這個位置，預覽列出原因。角色卡前後以第一個 `{{char_card}}` 為準，沒有角色卡位置時排在歷史前。其他選項為聊天記錄之前、指定聊天深度。
- 深度 0 在最後，1 在最新訊息之前，超出長度時放在最前一則歷史訊息之前。只計原始對話，試寫訊息也算一則。相同位置優先順序數值高的先插入，同值保留書架與條目順序。
- 關鍵字在最近 N 則訊息內逐則比對，不分英文大小寫。常駐略過關鍵字，仍受機率和冷卻影響。開啟遞迴的條目可由其他已命中條目的原始內容觸發。每回合每個條目只抽樣一次。
- 以目前規則重演歷史使用者訊息，每則為一回合。命中後額外持續指定回合數，然後進入冷卻。同一對話、回合和條目會得到固定抽樣結果。預覽本身不推進計數，沒有寫入觸發紀錄。
- 用 `node scripts/prompt-check.mjs http://localhost:5173/` 檢查儲存、深度、窄螢幕操作和預覽隔離。

## 介面文字

- 模板裡不能寫死中文（ESLint `no-raw-text`），全部放在功能自己的 `locales/zh-CN.json`。
- key 的前綴是功能 id，例如 `t('his-phone.title')`、`t('music.player.title')`。
- 改完簡體後跑 `npm run i18n:tw`，產生的繁體要逐條看用詞，常見錯誤加進 `scripts/gen-zh-tw.mjs` 的 `FIXES`。
- 英文寫在 `locales/en.json`，key 和變數要和簡體一樣。只給 AI 看的提示詞不用翻，把 key 列進 `tests/chinese-only.json`，會自動用簡體的；其他漏翻的測試不會過。
- 語言檔用到才下載：外殼和功能用 `offerMessages` 登記，`setLocale` 先下載再切換，失敗就留在原本的語言。所以 `setLocale` 要 `await`，也不要假設別的語言已經載入（要讀就先看 `isLoaded` 或有備用）。
- 程式把幾段字接成一句時用 `joined`、`labeled`、`quoted`、`aside`（`core/i18n/marks.ts`），標點會跟著語言換；給 AI 看的內容固定用中文標點。
- 認角色寫的名稱（心情、地方、美化包）時用 `everyWay(key)`，每種語言的說法都算。
- 提示詞是中文的。介面是英文時，`withLanguage`（`core/ai/language.ts`）會在送出前加一段話請 AI 用英文寫，`chat()` 已經做了，功能不用管。

## 安全

- API 金鑰只存在使用者自己的裝置，不上傳到任何伺服器。
- 匯出備份時可以選擇不含金鑰（見 [backup.md](backup.md)）。
- 之後的 MCP 代理不能記錄對話內容和金鑰。

## 檢查

`git commit` 前 husky 會自動跑：

```bash
npm run lint
```

```bash
npm test
```

截圖（先開 `npm run dev -- --port 5199`）：

```bash
node scripts/screenshots.mjs http://localhost:5199/
```

桌面滑鼠、舊版視窗偏好、縮放與 API 設定流程可用 Playwright 檢查。

```bash
node scripts/desktop-check.mjs http://localhost:5199/
```

## 桌面排版的版本

桌面排版存在 `home.layout`，裡面有版本號 `v`。改了外殼 App 的意義或位置時，要在 `src/shell/layout/layoutStore.ts` 的 `migrate` 把舊排版轉成新的，並在 `src/shell/__tests__/layoutMigrate.test.ts` 加測試。第 2 版把原本的 `shell:settings`（當時是美化）改成 `shell:beautify`，另外加上真正的 `shell:settings`（設置）。第 3 版把小遊戲放回主頁（插在應用商城後面；已經在別頁的不會重複加）。第 4 版多了天氣：左頁沒改過的換成新預設，改過的只在主頁最後加一個圖示。第 5 版多了外殼的「幫助」，放在設置後面（`addHelp`）。第 6 版多了交換日記和信件：右頁沒改過的換成新預設，改過的在最後一頁加圖示（`addPaper`）。第 7 版多了錢包：接在音樂後面，主頁沒有音樂的放在最後一頁（`addWallet`）。

內建的頁是 `left`、`main`、`right`（`BUILTIN_PAGES`）。編輯時一頁放不下會自動加頁，新頁的 id 是 `p4`、`p5`…，存在同一份排版裡，不需要升版本；離開編輯時只會拿掉這種自動加出來的空白頁（`pruneEmptyPages`），內建三頁就算空了也留著。擠頁的邏輯在 `src/shell/composables/usePageSpill.ts`。

手機直放的頁是一格一格擺的（`layout/cells.ts` 純計算，`layout/cellStore.ts` 寫回排版）：圖示佔一格，半排組件佔兩欄兩列，整排組件自己一列。每一項可以有 `at`（第幾欄第幾列）：一頁都沒有 `at` 時照順序排滿；拖過任何一項，整頁就記下位置，之後不會自己重排，可以留空格。拖動（`composables/homeCells.ts`）每換一格都從開始拖之前的樣子重算，經過的東西不會被弄亂：空格直接放，一樣大的互換，整排的插在中間，其他讓到最近的空位；圖示壓在組件上時不放。新增、從上一頁擠過來的用 `addToPage`、`makeRoom`，不要直接改 `items`。橫放的手機和寬畫面照順序排，不看 `at`。檢查：`node scripts/home-check.mjs <dev 網址>`。

桌面放了自己的照片時（`seeThrough`、`packs/see.css`），照片上的套組底色變淡，組件、Dock、單色圖示的底板半透明，濃淡和模糊在「美化」的「桌布」調。模糊預設關，而且只給組件和 Dock。

電腦和平板用另一個主畫面（`WideHomeScreen.vue`）：左邊側邊欄放常看的組件（預設日曆、天氣、音樂），右邊放 App 和其他組件，可以左右翻頁。`HomeHost.vue` 依尺寸切換，寬 760px 以上而且高 481px 以上才用（`layout/surface.ts`），只看尺寸，不分裝置。

主畫面不是由路由畫的：`ShellRoot` 在第一次到主畫面後就一直留著 `HomeHost`，開 App 時只變透明（`opacity: 0`＋`inert`），排版、捲動位置和組件資料都還在，回來才不會跳。**不要改成 `visibility: hidden` 或 `display: none`**：iPhone 會把畫好的內容清掉，回來時一塊一塊補畫，圖示的名字會整排不見。所以主畫面和組件不能靠 `onMounted` 更新：組件用 `useRepoQuery` 拿資料，回到主畫面時會自動在背後重讀；要知道主畫面有沒有露出來看 `homeShown`。

畫面切換要順，還有三件事（`tests/smooth.test.ts` 會檢查前兩項）：

- 桌面圖示、Dock 和 `GlassCard` 不用即時模糊（`backdrop-filter`）。一個畫面會有很多個，手機每多一個就多一層，會一塊一塊出現。要遮住後面就把底色調實。例外是使用者放了桌布照片、自己把「組件背後模糊」調高。
- 很快就好的載入不顯示「載入中」（`LoadingState` 過 0.3 秒才出現）。
- App 的畫面在桌面出現後趁空檔先載好（`useWarmScreens`），點開時載好才換過去、直接畫（`router/loadedScreens.ts`），中間不會露出空桌布。

很長的內容也要順：

- 聊天室只畫最後 60 則，往上翻到快頂時再接 60 則，畫面上的字留在原地（`ui/composables/useStick.ts`，短信也用它）。
- 同一張圖用 `useAssetUrl` 拿，只會讀一次、大家共用；沒人用 30 秒後才放掉。

## 返回

`src/ui/composables/usePages.ts` 用瀏覽器歷史的位置記住走過的每一頁，和離開時的樣子（捲到哪裡、停在哪個分頁）。返回一律退一步，不看網址的上下層；重新點進來就從頭開始。寫新畫面時怎麼用見 [adding-a-feature.md](adding-a-feature.md)，改完用 `node scripts/back-check.mjs <dev 網址>` 檢查。

手機主畫面怎麼排進一屏由 `layout/fitPlan.ts` 計算，`useFitPages.ts` 只負責量和寫。兩條規則，違反了 iPhone 上整個桌面會每一幀跳動：

- 只能量、只能監看**不會被排版結果改變**的尺寸（看不見的 `.probe` 時鐘、各組件自己的大小、頁面的 `--gap`），不可以「改樣式 → 量 → 改回去」。
- 進出編輯模式不能改變版面：編輯列和提示都浮在上面，不推開內容。

各種手機尺寸的檢查要跑一兩分鐘，可以加 `--part=1/3`、`--part=2/3`、`--part=3/3` 分三段同時跑。

改到主畫面時跑 `node scripts/mobile-check.mjs <dev 網址> --stable`，它會逐幀檢查回桌面、進出編輯時有沒有東西移動。

- 寬畫面的排版存在 `home.wide`，有兩區：`wide`（右邊）和 `side`（側邊欄），App 和組件都可以放在任一邊。它和手機的 `home.layout` 分開；新增、刪除、拖動、改尺寸都經過 `activePages()`，只動目前畫面上的那一份。同一個鍵的外觀設定兩邊共用。
- 翻頁用 `flipPages()`（不含側邊欄），第一頁是 `wide`，其他是 `p3`、`p4`…。自動加頁、擠頁、離開編輯時拿掉空白頁都和手機共用同一套。視窗太小、一頁放不下時，那一頁自己往下捲。
- 編輯時可以直接拖過去，也可以點開後按「移到側邊欄／移到右邊」（`switchArea`）。
- `home.wide` 的版本是 `v: 5`（第 3 版多了天氣；第 4 版多了一頁：交換日記、信件、小遊戲、短信；「幫助」預設不放，圖示才剛好兩排；第 5 版多了錢包，在第三頁放組件），轉換在 `layout/wideLayout.ts`。它要知道有哪些 App，所以由 `setupShell` 在功能登記完以後呼叫 `upgradeWide()`，不能在模組載入時跑。
- 右邊是 12 欄：App 佔 2 欄、`2x2` 佔 3 欄、`4x*` 佔 6 欄（窄時改成 3、6、12），高度照列數。內距、間距由 `WideHomeScreen` 統一給，組件要能填滿格子的高度。
- 側邊欄只有一種寬度，同樣高的尺寸只留一種（`sideSizes`），高度由內容決定。組件的窄版排法寫在 `@container side-column (max-width: 300px)`。

同一個組件可以放好幾份：第一份（和舊排版）沒有 `id`，鍵是 `widget:功能/組件`；之後每份多一個隨機 `id`，鍵變成 `widget:功能/組件#id`（`homeLayout.ts` 的 `itemKey`）。排版、拖動、尺寸和外觀設定都用這個鍵，所以每份分開記。多放的那份被拿掉時，它的外觀設定也一起清掉。
