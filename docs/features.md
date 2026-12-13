# 功能清單

目前所有功能都只有**假資料**（`data/mock.ts`），還沒有接 AI 或真的資料庫。資料重新整理後會回到預設值，只有外殼的設定（主題、語言、桌面排版、美化）會存在 localStorage。

主畫面：左頁（日曆、短信組件）、主頁（大時鐘、照片牆、隨筆、App 圖示）、右頁（番茄鐘、正在播放、小遊戲組件），Dock 是對話、短信、空間、他的手機。

| 功能 | id | 畫面 | 桌面組件 | 資料表 |
| --- | --- | --- | --- | --- |
| 日曆 | `calendar` | `home` 月曆、`day` 某一天 | `month` 4×4 | calendar_days、calendar_tasks |
| 短信 | `sms` | `home` 列表、`thread` 對話 | `unread` 4×2 | sms_threads、sms_messages |
| 番茄鐘 | `pomodoro` | `home` 計時 | `timer` 4×2 | pomodoro_sessions |
| 音樂 | `music` | `home` 搜尋、`library` 音樂庫、`collection` 歌單、`player` 播放頁（`?together=1` 一起聽） | `now-playing` 4×2 | music_tracks、music_collections |
| 照片牆 | `photo-wall` | `home` 兩欄瀑布流、上傳 | `grid` 2×2 | photos |
| 隨筆 | `notes` | `home` 列表、`edit` 編輯 | `latest` 2×2 | notes |
| 小遊戲 | `games` | `home` 遊戲列表、`guess` 猜詞 | `continue` 4×1 | games_progress |
| 對話 | `chat` | `home` 聊天列表、`room` 聊天室 | — | chat_threads、chat_messages |
| 寫卡 | `character` | `home` 角色卡、`edit` 編輯 | — | characters |
| 使用者 | `persona` | `home` 身分列表和編輯 | — | personas |
| 世界書 | `worldbook` | `home` 書架、`book` 條目 | — | worldbooks |
| 提示詞 | `prompts` | `home` 預設組、區塊排序、預覽 | — | prompt_presets |
| 應用商城 | `store` | `home` 推薦／應用／美化包／即將推出、`item` 應用詳情 | — | store_wishes |
| 空間 | `space` | `home` 動態、`post` 單則動態和留言 | — | space_posts、space_comments |
| 他的手機 | `his-phone` | `home` 鎖屏和他的桌面、`app?id=memo\|album\|chats\|browser` | — | his_phone |

外殼畫面（不是功能）：

| 畫面 | 網址 |
| --- | --- |
| 主畫面（長按 1 秒進入編輯模式） | `/` |
| 設定 | `/settings` |
| 桌面美化（桌布、主題、樣式、排版、CSS） | `/settings/theme` |
| 功能管理（開關每個功能） | `/settings/features` |
| 元件展示（開發用） | `/dev/gallery` |

## 各功能說明

- **日曆**：月曆、紀念日、每天的待辦。
- **短信**：像一般手機的簡訊，對話列表和聊天畫面。
- **番茄鐘**：專注計時，他會在旁邊陪你；時間到會提示對話裡的新訊息。
- **音樂**：搜尋（歌曲、歌手、歌詞高亮）、音樂庫、歌單、播放頁（歌詞捲動）、迷你播放器、一起聽。
- **照片牆**：上傳照片（先縮小再存），點開看大圖或移除。
- **隨筆**：寫心情，選心情顏色，還有一段用襯線字的「小聲說」。
- **小遊戲**：遊戲大廳和猜詞（提示、揭露字數）。
- **對話**：和他聊天，按日期分組，送出後他會「正在輸入」再回覆。
- **寫卡**：角色卡的名字、介紹、標籤、性格、場景、開場白。
- **使用者**：你在故事裡的身分，可以有好幾個，選一個使用。
- **世界書**：好幾本書，每本有條目（關鍵字觸發或常駐），可以個別開關。
- **提示詞**：區塊的順序和開關、編輯內容、看組好的結果和大約 token 數。
- **應用商城**：開關功能（關掉只是藏起來，資料不刪）、美化包預覽、即將推出的功能可以按「想要」。
- **空間**：你們兩個人的動態，發文（最多三張配圖）、按讚、留言，他會回覆。
- **他的手機**：先看到他的鎖屏，輸入四位數密碼（假資料是 `0520`）才能進去；有備忘錄、相簿、聊天記錄、瀏覽記錄。解鎖只在這次打開期間有效。

## 還沒做

- 所有功能的真資料（`data/real.ts`）和 AI 接入。
- 「一起聽」以外的功能連動（`links`）。
- 美化包「夢核」和「秀氣版」（商城裡顯示「即將推出」）。
- 備份與還原（見 [backup.md](backup.md)）。
