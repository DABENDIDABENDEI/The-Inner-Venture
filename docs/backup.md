# 備份與還原

> **目前狀態：設定的備份已經可以用**（設置 → 備份與還原），資料表還沒有。資料表的備份設定已經先寫在每個功能的 manifest 裡，`tests/registry.test.ts` 會檢查每張表都有登記。

## 原則

- 所有資料都存在使用者自己的裝置上（聊天、角色卡、世界書、圖片等在 IndexedDB，設定在 localStorage）。
- **API 金鑰只存在使用者自己的裝置，不上傳到任何伺服器。**
- **匯出備份時可以選擇不含金鑰**，預設不含。分享備份給別人時不會把金鑰一起送出去。
- 之後的 MCP 代理不能記錄對話內容和金鑰。

## 每張資料表的備份方式

manifest 的 `tables` 每一項都要寫：

```ts
tables: [
  { name: 'chat_threads',  version: 1, backup: 'small',  sync: true },
  { name: 'chat_messages', version: 1, backup: 'stream', sync: true },
]
```

| `backup` | 意思 | 例子 |
| --- | --- | --- |
| `'small'` | 資料量小，整張表一次讀進記憶體寫進備份 | 角色卡、世界書、設定 |
| `'stream'` | 可能很大，一批一批讀寫，不一次載入 | 聊天訊息、照片、日曆 |
| `false` | 不備份（快取、可以重新產生的資料） | — |

`sync` 表示之後有雲端同步時要不要同步這張表。

`version` 和 `migrate` 用來升級舊備份：還原時如果備份裡的版本比較舊，會依序跑 `migrate[舊版本+1]`、`migrate[舊版本+2]`…… 把每一列轉成新格式。

## 備份檔格式（預定）

一個 zip：

```
manifest.json        App 版本、建立時間、有哪些功能和資料表、是否含金鑰
settings.json        外殼設定（主題、語言、桌面排版、美化、自訂 CSS）
tables/<表名>.jsonl  每列一行 JSON
media/               照片等二進位檔
secrets.json         只有勾選「包含金鑰」時才有
```

## 還原

1. 讀 `manifest.json`，列出備份裡有、但目前沒安裝或關掉的功能，讓使用者決定。
2. 每張表依 `version` 跑 migrate。
3. 寫入前先把目前的資料另存一份，還原失敗可以退回。
4. 外殼設定最後還原，避免美化 CSS 寫壞時看不到畫面（還有安全模式可以救）。

## 目前的備份檔（第 1 版）

目前的 JSON 備份只含設定。匯出和還原都不會讀寫 IndexedDB 中的角色卡、世界書和圖片。儲存空間的「刪除這台裝置上的所有資料」經兩次確認後，會一併刪除設定與這些內容。

```json
{ "app": "baby", "format": 1, "createdAt": 1765765200000, "secrets": false, "settings": { "theme": "dark", "home.layout": { … } } }
```

- `settings` 是 localStorage 裡所有 `baby:` 開頭的設定（去掉前綴）。`backup.last`（上次備份時間）是這台裝置自己的，不放進備份。
- `secrets: false` 時，`api.profiles` 每一組的 `apiKey` 是空字串。還原時，同一組配置（`id` 一樣）沿用這台裝置原本的密鑰。
- 還原會先清掉所有 `baby:` 設定再寫入，然後重新載入。
- 讀檔、組檔、還原的邏輯是純函式，在 `src/shell/backup/backupFile.ts`，測試在 `src/shell/__tests__/backupFile.test.ts`。
- 之後加上資料表時改成 zip（上面的預定格式），`format` 升到 2；還原時要認得第 1 版。

## 目前可以先用的

- **主題碼**：設定 → 桌面美化 → 主題，可以把目前的主題模式、全局樣式、排版和自訂 CSS 匯出成 `BABY1:` 開頭的文字（不含桌布和個別圖示的樣式），貼到別台裝置匯入。主題碼不含任何金鑰或聊天內容。
