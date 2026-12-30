# 音樂：來源、登入和伺服器

程式在 `src/features/music/`。歌從哪裡來由「音樂設置」決定，畫面不用管（`data/sources/`）：

| 來源 | 要準備什麼 | 能做什麼 |
| --- | --- | --- |
| 公開音源（預設） | 不用 | 搜尋歌曲、播放、歌詞、匯入公開的歌單和排行榜 |
| 自己的伺服器 | 架一個（下面） | 上面全部，加上登入網易雲、搜尋歌單／專輯／歌手、貼短網址、從個人主頁匯入 |

- 公開音源是 GD 音乐台（music.gdstudio.xyz）的免費 API：非官方、5 分鐘最多 50 次、要標示出處（畫面上有寫）。隨時可能停用，所以搜尋等停止打字才查，封面網址自己算，不另外問。
- 填了自己的伺服器後，全部走自己的伺服器，不會再問公開音源；要付費的歌也不會偷偷改用別的來源。

## 為什麼要伺服器

網易雲不讓別的網站直接連（沒有開放 CORS），也沒有公開的登入 API。baby機 是放在 GitHub Pages 的靜態網站，沒有自己的後端，所以要有一個中間人幫忙轉達。

`server/music-worker.js` 就是這個中間人：一個檔案，貼到 Cloudflare Workers 就能用，不用改任何東西，免費額度一天十萬次。

1. 註冊並登入 [Cloudflare](https://dash.cloudflare.com)。
2. 「Workers 和 Pages」→「建立」→「建立 Worker」→「部署」。
3. 「編輯代碼」→ 刪掉原本的內容 → 貼上 `server/music-worker.js` 全部 →「部署」。App 裡「搭建伺服器」也能直接複製這份程式碼。
4. 把網址（`https://….workers.dev`）貼到「音樂設置」的「伺服器地址」，按「測試連接」。

- 只想給自己的網站用時，把檔案最上面的 `ALLOW_ORIGIN` 改成網站的網址。
- 有些地區連不到 `workers.dev`，要在 Cloudflare 綁自己的網域。
- 已經有 NeteaseCloudMusicApi 的人直接填那個網址：路徑和參數一樣（少了 `/link`，貼短網址時會請使用者改貼完整網址）。

## 登入

| 方式 | 過程 |
| --- | --- |
| 掃碼 | `/login/qr/key` → `/login/qr/create` → 每 2.5 秒問一次 `/login/qr/check`（800 過期、801 等待、802 已掃描、803 成功）。二維碼在手機上畫，不經過別的網站 |
| 手機號 | `/captcha/sent` 寄驗證碼 → `/login/cellphone`。只收驗證碼，不收密碼 |
| Cookie | 使用者自己從 music.163.com 複製 `MUSIC_U` 貼上 |

三種最後都一樣：拿到 `MUSIC_U` 後問一次 `/user/account`，問得到是誰才算登入成功，再用 `/user/playlist` 讀歌單。

- `MUSIC_U` 等於帳號的鑰匙：只存在這台裝置（設定 `music.login`），不進備份、不放網址、不寫記錄、不給 AI；每次請求放在 POST 的內容裡帶給自己的伺服器，伺服器用完就丟。
- 登出時掃碼和手機號的登入會一起註銷；貼上來的 Cookie 是瀏覽器那邊的登入，只從這裡忘掉。

## 被擋下來時

網易雲會擋它覺得有風險的網路，海外機房尤其常見。能做的：

- 每台裝置固定用同一個裝置編號和 `NMTID`，不會看起來一直換裝置。
- 兩種管道：桌面版（eapi）和網頁版（weapi）。回 `-460`、`-462`、`-7` 時換另一種再問一次；標準和較高音質直接走網頁版（比較不會被擋，音質一樣），無損先走桌面版。
- 還是被擋（例如 `8821` 要驗證）就告訴使用者換一種登入方式。不繞過驗證碼，也不假造 IP：伺服器只轉達使用者自己的 IP。

## 檢查

- `npx vitest run src/features/music tests/music-worker.test.ts`：連結、歌詞、播放清單、包裝格式、換管道、不洩漏登入資訊。
- `node scripts/music-check.mjs http://localhost:5173/`：整條路走一遍。網易雲和公開音源是假的（`scripts/fake-music.mjs`），伺服器用真的 `server/music-worker.js`。
