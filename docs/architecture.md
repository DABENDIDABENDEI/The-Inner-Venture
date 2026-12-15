# 架構

baby機 是一支「手機裡的手機」：一個桌面（主畫面）加上很多個小 App。每個小 App 都是一個**功能模組**，可以單獨開關、拿掉，不會影響其他功能。

## 技術

| 用途 | 用的東西 | 目前狀態 |
| --- | --- | --- |
| 介面 | Vue 3 + TypeScript + Vite | 已使用 |
| 狀態 | Vue 的 `ref`／`reactive`（之後需要時再用 Pinia） | Pinia 已安裝，還沒用到 |
| 路由 | Vue Router（hash 模式） | 已使用 |
| 語言 | vue-i18n；簡體是主要語言，繁體用 OpenCC 產生 | 已使用 |
| AI 設定 | `src/core/ai`：API 配置（`profiles`、`activeProfile`）、拉模型清單、測試連線；Claude 走 `/messages`，其他走 OpenAI 相容格式 | 已使用 |
| 本機資料庫 | Dexie（IndexedDB） | **還沒接**，目前設定存在 localStorage |
| 原生 App | Capacitor | **還沒接** |
| 測試 | Vitest + jsdom；截圖用 Playwright | 已使用 |

## 資料夾

```
src/
  core/       基礎服務：feature（功能註冊）、i18n、storage、theme、events、platform
  ui/         共用元件（玻璃卡片、按鈕、列表列、抽屜、彈窗、聊天泡泡……）
  shell/      外殼：主畫面、編輯模式、桌面美化、設定、路由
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
  - 事件（`@/core/events` 的 `on`／`emit`）；
  - 路由跳轉（`featureRoute('music', 'player')`）；
  - manifest 裡的 `links`、`tools`、`chat.promptFragments`、`chat.cards`。
- 只能 import `@/core/<服務>`，不能直接 import 服務裡面的檔案。

## 大小限制（ESLint 會擋）

- 一個檔案最多 300 行（不算空行和註解）。
- 一個函式最多 50 行。
- `.vue` 的 `<template>`、`<script>`、`<style>` 各最多 150 行。

超過就拆成元件（`components/`）、組合式函式（`composables/`）或純邏輯（`logic/`）。

## 資料：假資料和真資料

每個功能在 `data/repo.ts` 定義資料介面，再寫 `data/mock.ts`（假資料）。之後寫 `data/real.ts`（真資料）。

- 畫面一律用 `useRepoQuery(featureId, (repo) => repo.xxx())` 或 `loadRepo(featureId)` 拿資料，不直接 import mock。
- 設定 →「開發者」裡的**假資料模式**打開時，所有功能都用 mock；關掉時有 real 的功能用 real，沒有的還是用 mock。
- `useRepoQuery` 的 `data` 是 `shallowRef`：要更新畫面時換一份新物件（`data.value = { ...data.value, list: [...] }`），不要直接 push。

## 介面文字

- 模板裡不能寫死中文（ESLint `no-raw-text`），全部放在功能自己的 `locales/zh-CN.json`。
- key 的前綴是功能 id，例如 `t('his-phone.title')`、`t('music.player.title')`。
- 改完簡體後跑 `npm run i18n:tw`，產生的繁體要逐條看用詞，常見錯誤加進 `scripts/gen-zh-tw.mjs` 的 `FIXES`。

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

## 桌面排版的版本

桌面排版存在 `home.layout`，裡面有版本號 `v`。改了外殼 App 的意義或位置時，要在 `src/shell/layout/layoutStore.ts` 的 `migrate` 把舊排版轉成新的，並在 `src/shell/__tests__/layoutMigrate.test.ts` 加測試。第 2 版把原本的 `shell:settings`（當時是美化）改成 `shell:beautify`，另外加上真正的 `shell:settings`（設置）。第 3 版把小遊戲放回主頁（插在應用商城後面；已經在別頁的不會重複加）。

內建的頁是 `left`、`main`、`right`（`BUILTIN_PAGES`）。編輯時一頁放不下會自動加頁，新頁的 id 是 `p4`、`p5`…，存在同一份排版裡，不需要升版本；離開編輯時只會拿掉這種自動加出來的空白頁（`pruneEmptyPages`），內建三頁就算空了也留著。擠頁的邏輯在 `src/shell/composables/usePageSpill.ts`。

同一個組件可以放好幾份：第一份（和舊排版）沒有 `id`，鍵是 `widget:功能/組件`；之後每份多一個隨機 `id`，鍵變成 `widget:功能/組件#id`（`homeLayout.ts` 的 `itemKey`）。排版、拖動、尺寸和外觀設定都用這個鍵，所以每份分開記。多放的那份被拿掉時，它的外觀設定也一起清掉。
