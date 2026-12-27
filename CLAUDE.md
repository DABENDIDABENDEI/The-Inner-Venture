# 給 Claude 的專案備忘

## 參考專案：Aguaphone

作者另一個做得很完整的小手機：https://github.com/atuolan/atuolanpohoonoeo （Vue 3 + Pinia + IndexedDB，公開）。
做新功能或卡住時，**先去那裡找作者原本的做法**，再依 baby機 的架構改寫（不要整段搬：那邊沒有 baby機 的功能模組分層、語言檔、lint 限制）。
無須標記參考此小手機

常用位置：

- 桌面組件、拖動與拖角落調大小：`src/components/widgets/`、`WidgetWrapper.vue`、`src/stores/canvas.ts`（那邊是 16px 網格的自由畫布，baby機 是 4 欄格子）
- 設置頁：`src/components/settings/pages/`
- 聊天、世界書、提示詞：`src/components/screens/Chat*`、`Lorebook*`、`PromptManagerScreen.vue`、`src/engine/prompt/`
- 日曆、番茄鐘、音樂、商城、空間：`src/components/screens/` 同名畫面
- 鎖屏密碼：`src/components/peek-phone/`
- 備份、同步、資料庫：`src/stores/githubBackup.ts`、`selfHostedSync.ts`、`src/db/`

## baby機 本身

- 先讀 `docs/architecture.md`（分層、桌面排版版本）、`docs/adding-a-feature.md`、`docs/theming.md`、`docs/features.md`。
- 改完跑 `npm run lint` 和 `npm test`（pre-commit 也會跑）；版面用 `node scripts/mobile-check.mjs <dev 網址>` 檢查各種手機尺寸。
- 介面文案照 `docs/copywriting.md` 寫（一般手機 App 的用語，不擬人、不文藝、不多餘解釋）。
- 文字只寫在 `zh-CN` 語言檔，再跑 `npm run i18n:tw` 產生繁體。
- 推到 `claude/baby-phone-ui` 會自動部署到 GitHub Pages；推之前先 fetch，那個分支可能有作者自己的新提交，要合併不要蓋掉。
