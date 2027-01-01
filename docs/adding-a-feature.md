# 新增一個功能

以「空間」（`src/features/space/`）為例。

## 1. 資料夾

```
src/features/space/
  index.ts            manifest（必要）
  types.ts            這個功能的型別
  data/repo.ts        資料介面
  data/mock.ts        假資料（export default 一個 repo）
  locales/zh-CN.json  簡體文字（手寫）
  locales/zh-TW.json  繁體文字（npm run i18n:tw 產生）
  locales/en.json     英文文字（手寫；只給 AI 看的提示詞可以不寫）
  screens/            畫面，一個畫面一個檔案
  components/         只有這個功能用的元件
  composables/        這個功能的組合式函式
  logic/              純函式（好測試）
  __tests__/          單元測試
```

功能 id 只能用小寫英數和連字號（`his-phone`），資料夾名稱和 id 一樣。

## 2. manifest

```ts
import { defineFeature } from '@/core/feature'

export default defineFeature({
  id: 'space',
  name: 'space.name',             // 語言檔 key
  icon: 'star',                   // src/ui/icons/paths.ts 裡的名稱
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
  },
  screens: {
    home: () => import('./screens/FeedScreen.vue'),
    post: () => import('./screens/PostScreen.vue'),
    person: () => import('./screens/PersonScreen.vue'),
  },
  homeIcon: { screen: 'home' },   // 主畫面圖示點下去開哪個畫面
  data: { mock: () => import('./data/mock') },
  tables: [{ name: 'space_posts', version: 1, backup: 'small', sync: true }],
})
```

其他可選欄位：

- `widgets`：桌面組件。`{ id, size: '2x2' | '4x1' | '4x2' | '4x4', sizes?, component }`
  - `size` 是預設尺寸；`sizes` 列出另外還能拉成的尺寸（編輯模式拖組件右下角）。`2x2` 是半排方塊，其他是整排；1／2／4 是列數。
  - 組件會收到 `size` prop，要自己排好每一種尺寸（通常在根元素加 `:data-size="size"`，再用 CSS 分開寫）。方塊和整排 2 列的高度用 `var(--square-height, 168px)`。
- `requires`：依賴的功能 id。
- `alwaysOn`：固定開著、不能關，只有應用商城用。
- `settings`：功能自己的設定頁。
- `links`：和其他功能的連動（使用者可以在應用商城的應用詳情裡開關）。
- `tools`：給 AI 用的工具。
- `chat`：和聊天的關聯，寫在功能自己的 `chat.ts` 再放進 manifest。三種都是選填，使用者可以按對話開關。`knows`、`actions` 在聊天設定裡是一格一盞燈，`short` 是燈上的名字（四個字內），`icon` 是圖示：
  - `knows`：AI 可取得的資訊。`{ id, label, short, icon, defaultOn, solo?, build(ctx) }`，`build` 回傳一小段文字，空字串就不放。只和一位角色有關的寫 `solo: true`，群聊裡就沒有這一項。私密的內容 `defaultOn` 寫 `false`；日曆的待辦和經期例外，因為角色要能自己問、又不重複記，更新通知和說明裡都寫明了怎麼關。
  - `shares`：「＋」裡可以分享的東西。`{ id, label, icon, list(ctx) }`，回傳 `ShareCard[]`（`title`／`note` 給人看，`text` 給 AI 看，`link` 點開回到你的畫面）。
  - `actions`：他能做的事。`{ tag, label, short, icon, guide, groupGuide?, defaultOn, anywhere?, group?, state?(ctx), run(text, ctx) }`，他在回覆裡寫 `<tag>內容</tag>` 就會執行。改使用者資料的（日曆、天氣城市）要做到「不重複改」：`state` 回傳現在記了什麼，寫在說明下面，他才知道要不要問、要不要改；`about` 寫是 `knows` 的哪一項，使用者關掉那一項時就不說；`label` 寫成做完的樣子（「更新了日历」），`run` 只回傳改了什麼（一行字），兩個會接成「更新了日历：明天看電影」顯示在訊息下面，也會在下次告訴他最近做過，本來就那樣、沒有改到就回傳 `false`，不顯示也不算做過。`anywhere: true` 表示短信裡也能做；空間留言、小遊戲這些地方只說話，不給操作。`group`：`also` 群聊也能做、`only` 只有群聊、`never` 群聊不行；群聊裡 `ctx.characterId` 是說話的那位。`ctx.post?.({ share })` 可以在這次回覆裡多放一張卡片。例子：`features/calendar/chat.ts`、`logic/edits.ts`。
  - `invites`：可以一起做的事，角色和使用者都能拿來邀請對方。`{ id, label, icon, detail?, needs?, card(ctx, detail), accept?(ctx, detail) }`。`card` 做出邀請卡（標題、一句話、接受後打開哪裡），現在不能邀就回傳 `undefined`；`accept` 是接受後要先存的東西；`detail` 是語言檔的 key，告訴角色「｜」後面怎麼寫，一定要寫的加 `needs: true`。接受後會打開 `card` 的 `link`，沒有 `link` 就留在聊天，由角色接著說。例子：`features/games/chat.ts`（`?with=角色` 進來直接開局）、`features/calendar/invite.ts`（約定）。
  - `sheets`：「⊕」裡的一格，點了打開你自己的抽屜。`{ id, label, icon, component }`，元件收到 `open`（v-model）、`context`、`people`（`TalkPerson`）、`group`，填好後送出 `send` 事件、帶一張 `ShareCard`；訊息由聊天存。
  - `cards`：你自己畫的聊天卡片。`{ id, component }`，元件收到 `card`、`mine`、`context`；分享卡（`ShareCard`）的 `view: { key: '功能/id', ref }` 指到它，`ref` 是你那邊的編號。狀態（拆了沒、收了沒）存在你的功能裡，卡片打開時自己查。功能停用時會改用一般的分享卡，所以 `title`、`note` 照樣要寫；`mark` 是列表和通知裡方括號的字（`[红包] 祝福语`）。
  - 例子：`features/wallet/chat.ts`。
  - `now`：現在正和這位角色一起做的事，顯示在聊天室上方。`{ id, build(ctx) }` 回傳 `{ icon, text, link, same? }`，沒有就 `undefined`。使用者收起後，字有變才會再出現；字會一直變的（剩幾分鐘、播到哪首）用 `same` 認出是同一件事。
  - 要在你的畫面裡把東西拿去問某位角色：`loadRepo('chat')` 的 `shareTo(角色, card)` 會放進對話並回傳對話 id，再開 `featureRoute('chat', 'room', { id, ask: '1' })`，他就會接著說話。
  - 例子：`features/space/chat.ts`、`features/music/chat.ts`。
- `tools`：Agent 模式的工具，寫在自己的 `agent.ts` 再放進 manifest，會自動出現在工具設定頁和提示詞 App。`{ name, label, icon, guide, kind, input, about?, instead?, seconds?, defaultPermission, run(input, ctx) }`：
  - `name` 寫成 `功能_做什麼`；`input` 是參數名稱，加 `?` 的可以不寫，收到的一律是文字；`guide` 寫給 AI 看，說清楚參數格式。
  - `run` 回傳 `{ text, brief }`：`text` 給 AI 看，`brief` 是步驟卡上的一行。找不到就回空字串，會自動說「沒有找到」；改東西的要自己做到「一樣的不重複改」。
  - 要放卡片進對話用 `ctx.post?.({ share })`；要花時間的寫 `seconds`，用 `ctx.progress('3 / 12')` 顯示進度，並看 `ctx.signal`。
  - 看私密內容的一定要寫 `about`；會替使用者寫東西、又不容易復原的，`defaultPermission` 寫 `ask`。
  - 例子：`features/calendar/agent.ts`、`features/music/agent.ts`。
- `prompts`：這個功能的提示詞接口，寫在自己的 `prompts.ts` 再放進 manifest。例子：`features/chat/prompts.ts`、`features/space/prompts.ts`。
  - `slots`：聊天提示詞裡的一段資料。`{ name, label, place, build(ctx) }`，使用者就能在提示詞組裡寫 `{{name}}`；沒寫時自動補在聊天記錄之前（`before`）或之後（`after`）。也要放進內建的兩組（`features/prompts/data/builtin.ts`）。可以和 `chat.actions` 配成一對：他用標記寫、下次從這裡讀回來（像 `bond`）。
  - `texts`：請 AI 做一件事用的提示詞。`{ key, label, vars }`，內文寫在語言檔，問 AI 時用 `wording(key, { 變數 })` 拿，不要用 `t()`。登記之後使用者就能在提示詞 App 改。`vars` 的每個名字在 `src/core/i18n/locales` 的 `prompt.args` 要有中文名稱。固定的輸出格式（JSON 之類）不要放進去，另外接在後面，才不會被改壞。
  - 提示詞怎麼寫：對他說「你」，對方用 `{user}`；講具體要做什麼，別堆規則；不要「扮演」「請以……身份」這種口氣。
- `inbox`：還沒看的東西，`() => Promise<InboxItem[]>`，每則是 `{ id, name, text, at, link, seed?, avatarId?, count? }`。桌面圖示的數字、鎖屏和系統通知都用這份，不用另外做。看過就不要再回傳；有變動時發 `<功能>:changed` 事件，並寫進 `emits`，數字才會馬上更新。例子：`features/sms/inbox.ts`。
- `jukebox`：會放音樂的功能才寫，`() => import('./jukebox')`，default 是 `Jukebox`（歌單、播放、暫停、正在放什麼）。別的功能用 `useJukebox()` 拿，沒有就是 `undefined`；`play` 和 `resume` 要在使用者按下的當下呼叫，手機才准出聲。
- `background`：打開 App 後在背後跑的事，例如短信的主動發短信（`features/sms/logic/background.ts`）。`() => import(…)`，那個檔案的 default 是啟動用的函式；每次做事前自己看 `isUsable`。
- `ai.slots`：這個功能會用到 AI 的地方，之後可以各自選模型。

每個資料表都**必須**寫 `backup` 和 `sync`，`name` 要和 `collection()` 的名字一樣，這樣就會自動進備份；`tests/registry.test.ts` 會檢查有沒有漏掉的（見 [backup.md](backup.md)）。

## 3. 註冊

`src/features/registry.ts` 加兩行：

```ts
import space from './space'
// …
export const FEATURES = [ /* … */, space ]
```

拿掉一個功能 = 刪掉這兩行和資料夾。主畫面排版指到不存在的功能時會自動略過。

## 4. 畫面

```vue
<script setup lang="ts">
import { useI18n } from '@/core/i18n'
import { useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock } from '@/ui'
import type { SpaceRepo } from '../data/repo'

const { t } = useI18n()
const { data, loading, error, reload } = useRepoQuery('space', (r: SpaceRepo) => r.feed())
</script>

<template>
  <AppScreen screen="space" feature="space" :title="t('space.title')" back-to="/">
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <!-- … -->
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  /* 只用主題變數（var(--glass-bg)、var(--accent)……），不要寫死顏色 */
}
</style>
```

- 頂欄返回、滑動返回和系統返回都是退回上一頁，從哪裡進來就回到哪裡。`back-to` 只在直接打開這一頁、前面沒有東西時才用。存好或刪掉以後要離開時用 `useBack(() => 備用的頁)`，不要自己 `router.push` 到固定的頁；刪掉東西時把它的 id 傳進去（`back(id)`），和它有關的頁會跳過。
- 分頁、選了哪一天這類返回時要還在的狀態，用 `useKept('名字', 初始值)` 代替 `ref`；`AppScreen` 的捲動位置會自己還原，自己捲動的區塊用 `useKeepScroll(el)`。用 `node scripts/back-check.mjs http://localhost:5173/` 檢查。
- 畫面網址是 `/app/<功能 id>/<畫面>`，參數放 query：`featureRoute('space', 'post', { id })`。
- `AppScreen` 會加上 `data-screen`、`data-feature`，使用者的美化 CSS 靠這些選到你的畫面。
- 在語言檔加 `help: { intro, tips, faq }`，標題旁就會出現「?」說明，「幫助」裡的 AI 也照這份回答（見 [features.md](features.md#幫助與自檢)）。`faq` 至少兩題，寫最常卡住的地方；沒寫測試不會過。文字要短：一句話說是做什麼的，再列兩三條怎麼用。寫法和固定用詞見 [copywriting.md](copywriting.md)。
- 內容要貼滿螢幕兩邊時（照片、一整張的列表）用 `<AppScreen bleed>`，左右留白由內容自己決定。分頁很寬、下面緊接列表時用 `<SegmentTabs look="line">`。
- 一頁分成幾類、下面是一大塊內容時用 `<FolderBox>`（短信、我的音樂、美化、今日計劃）：選到的分頁和面板是同一條外框，換分頁時會滑過去。`#corner` 放右上角的頭像，面板會繞著它走；`icons` 讓手機上沒選到的只剩圖示；`side` 讓寬螢幕分成左右兩欄；顏色用 `--folder-bg`、`--folder-line`、`--folder-ink` 換。外框的算法在 `src/ui/logic/folderPath.ts`。
- 新增的按鈕用 `<FloatButton>`（固定在右下角），頂欄的「更多」用 `<MenuSheet>`，日期或數字後面的模糊大字用 `<BlurDigits>`。
- 動畫只動位移、大小和透明度，寫在 `@media (prefers-reduced-motion: no-preference)` 裡；要用程式播的用 `@/ui` 的 `play()`（系統關掉動態效果時不播）和 `burst()`（濺開小點）。句子裡會變的數字用 `<RollText>`。一行從一個清單移到另一個清單的做法看 `calendar/composables/useFlight.ts`。畫面上方的數字正在變、不想被輕提示蓋住時，在 `AppScreen` 加 `data-toasts="low"`。
- 選角色用 `<PeopleSheet>`（可以複選）或 `<PersonSheet>`（單選），換身分用 `<IdentitySheet>`，三個都和角色庫長得一樣，不要自己排清單。
- 頂部的裝飾（封面、推薦卡、簽名）加起來不要超過螢幕高度的四分之一，留位置給真正有用的內容。
- 樣式一定包在 `@layer features { }` 裡，不能用 `!important`。
- 共用元件從 `@/ui` 拿；需要新的共用元件時加在 `src/ui/components/` 並從 `src/ui/index.ts` 匯出。

## 5. 主畫面

預設排版在 `src/shell/layout/homeLayout.ts`。使用者在編輯模式改過的排版會覆蓋預設值；新功能也可以從編輯模式的「＋」加進桌面。

主畫面會一直留著，組件只掛載一次。資料用 `useRepoQuery` 拿，回到主畫面時會自動重讀；不要只在 `onMounted` 或 setup 裡算一次「今天」這類會變的東西。`2x2` 的組件高度寫 `var(--square-height, 168px)`，才會和旁邊的一樣高。

### 寫在紙上的東西

要做成手寫的樣子（日記、信、便條）用 `core/paper` 和 `ui` 的這幾個，不要自己再寫一套：

- `PaperSheet`（一張紙：底色、橫線、紙膠帶、筆跡）、`PaperText`（內文：`~~劃掉~~`、`==重點==`、別人寫在旁邊的字）、`StickerArt`（貼紙）、`PaperPick`（選紙和膠帶）、`PenPick`（選筆跡和墨水）。
- 筆跡跟著人走：`penOf(角色 id)`、你自己是 `penOf('me')`，在哪裡寫都一樣。角色第一次寫東西時請他自己選（`hasPen` 是 false 時），存進 `setPen`。
- 字型很大，用到時才載入，而且整段字都載好才一次換上（`useHand`、`useHandIn`，把狀態放在 `data-ink`），不會兩種字混在一起；`PaperSheet` 已經處理好。換字型時要選繁體、簡體都齊的。
- 加新的紙、膠帶、墨水、貼紙：`core/paper/types.ts` 補名字、`core/theme/tokens-sheet.css` 補顏色、核心語言檔 `common.paper` 補名稱；貼紙的形狀在 `StickerArt.vue`。

### 對話裡發生了一件事

不是誰說的話，是一行小字（「他收下了你的紅包」）：在 `actions` 裡用 `ctx.post?.({ event })`，加 `first: true` 就放在他這次說的話前面；不是在回覆裡發生的（使用者自己點的、時間到了）發 `chat:event`。訊息被刪掉或重新生成時會發 `chat:dropped`，裡面有那幾張卡片，功能自己把還沒完成的收回來。

動作現在沒有東西可以做時，用 `ready(ctx)` 回傳 `false`（沒有還沒收的紅包就不教他怎麼收），提示詞會短一點。

### 他拿東西來找你

功能裡的角色做好了一件東西（寫完日記、信送到了），用 `emit('companion:tell', { characterId, text, share, notice })`：`text` 是他說的話，和那件東西同一次 API 一起寫好，不用再問；`share` 是點了會打開的卡片。沒聊過、被封鎖或聊天停用時會改用 `notice`。只是發生了一件事、想讓他自己決定要不要說，用 `companion:cue`（會用一次 API，而且有次數限制；和哪一項 `knows` 有關就寫 `topic: '功能/id'`）。一次玩好幾局、聽好幾首這種，離開時總結成一次再發，不要每一次都發。

## 6. 截圖和檢查

1. 在 `scripts/screens.json` 加上畫面網址。
2. 跑截圖，亮色和暗色都要看。動到聊天、角色卡、提示詞時跑 `node scripts/chat-check.mjs http://localhost:5173/`，動到引用、表情包、記憶、收藏或聊天記錄時跑 `talk-check.mjs`，動到短信或拉黑時跑 `sms-check.mjs`，動到下棋時跑 `games-check.mjs`，動到猜詞、你畫我猜、二十問、真心話時跑 `rounds-check.mjs`，動到番茄鐘時跑 `pomodoro-check.mjs`，動到幫助時跑 `help-check.mjs`，動到角色卡列表、身分或選角色的抽屜時跑 `people-check.mjs`，動到空間時跑 `space-check.mjs`，動到錢包、紅包或禮物時跑 `wallet-check.mjs`，動到美化包時跑 `pack-check.mjs`（可以加 `--part=1/4` 分段），加了畫面或改了英文文案時跑 `english-check.mjs`（都用 `scripts/fake-api.mjs` 的假 API，不會連到真的服務；新功能要問 AI 時也可以拿它寫檢查）。
3. `npm run i18n:tw`，檢查繁體用詞。
4. `npm run lint`、`npm test` 都要過才能 commit。
5. 在 [features.md](features.md) 補上這個功能。

## 編輯表單與捲軸

- 長文字用 `TextField` 的 `multiline`，右上角自動有「展開編輯」。一定要自己寫 `textarea` 時，旁邊放一個 `ExpandEditor`（程式碼加 `code`；會立刻套用的內容加 `lazy`，關掉才交回去）。
- 要選角色或身分時，不要自己排一份名單：選一位用 `<PersonSheet>`（或 `<CompanionSheet>`），選好幾位用 `<PeopleSheet>`，自己排版時用 `usePeople()` 配 `<PeopleBar>`。名單用 `listPeople()` 拿，超過 `FEW` 位會出現搜尋和標籤，最近聊天的在前。規則在 `core/identity/people.ts`，改完跑 `people-check.mjs`。
- 功能裡有「一位角色陪你」時，不要另外做設定：用 `companionFor('<功能>')` 取得他、`meFor({ characterId })` 取得他認識的你，畫面上點頭像開 `<CompanionSheet place="<功能>" @pick="重讀">`。要讓使用者換自己的身分就用 `<IdentitySheet>`，選了之後要改哪裡由功能決定，`hint` 說清楚影響範圍。
- `chat.ts` 的 `knows`、`actions` 會收到 `ctx.personaId`（這段對話裡的你）。資料有分身分的話，只給他看這個身分的。
- 在 `BottomSheet` 裡編輯東西時，用 `useDraft(() => form)`：填好初始值後呼叫 `mark()`，再把 `:dirty` 和 `@save` 傳給抽屜。使用者用任何方式關抽屜都會先問要不要保存；存好後由功能自己把 `open` 設成 `false`。
- 整頁的編輯畫面用 `useLeaveGuard(() => dirty.value)` 配 `UnsavedDialog`，返回時會先問；存好或刪掉後先 `mark()` 再換頁。頁面上有連結可以點走時，提醒裡的「保存」要接 `leave`，存好後才會去使用者點的地方（例子見 `useCardEditor.ts`）。用 `node scripts/leave-check.mjs http://localhost:5173/` 檢查。
- 捲軸統一寫在 `src/core/theme/base.css`。功能裡只能用 `scrollbar-width: none` 藏起來，不要另外設粗細和顏色。
