# 美化

baby機 有兩套內建主題：**薄暮**（白天，亮色）和**水底**（夜間，暗色），也可以跟隨系統。樣式是液態玻璃加一點夢核：模糊的玻璃卡片、發光的文字、粉色強調色 `#FFC6DD`。

使用者可以在兩個地方改外觀：

1. **主畫面編輯模式**：長按主畫面 1 秒，圖示開始晃動。點一個圖示或組件可以單獨改顏色、圓角、邊框、陰影、圖示、CSS；組件還可以選大小（自動／小／中／大）。也可以「套用到全部」。
   - 組件大小用 `zoom` 縮放整個組件（`WidgetSlot` 的 `.body`），寬度照樣填滿格子。「自動」吃主畫面每頁的 `--widget-zoom`：頁面越矮（`HomeScreen.vue` 的 container query）縮得越多；選了小／中／大就固定比例（`WIDGET_ZOOM`）。
2. **桌面上的「美化」App**（`/beautify`，和「設置」是兩個不同的 App）：
   - 主題：薄暮／水底／跟隨系統，也在這裡切換。
   - 桌布：白天和夜間各一張，可以調模糊和變暗。
   - 主題：把目前的美化存成主題，或貼上別人分享的主題碼（`BABY1:` 開頭）。
   - 樣式：全部圖示和組件的預設樣式。
   - 排版：欄數、圖示大小、間距、Dock、是否顯示名稱。
   - CSS：進階自訂 CSS。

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
| `--glass-bg`、`--glass-border`、`--glass-shadow`、`--glass-blur` | 玻璃卡片 |
| `--pill-bg`、`--pill-text`、`--pill-glow` | 主要按鈕 |
| `--ghost-bg`、`--ghost-border` | 次要按鈕 |
| `--row-bg`、`--row-border`、`--hairline` | 列表 |
| `--icon-bg`、`--icon-shadow`、`--radius-icon` | 主畫面圖示 |
| `--wallpaper`、`--wallpaper-beam` | 背景 |
| `--font-serif`、`--weight-thin`、`--weight-light`、`--weight-regular` | 字型 |
| `--ui-zoom` | 介面大小。設定裡選「小／中／大」時 `<html data-size>` 會是 `small`／`medium`／`large`，整個畫面（含彈窗、鎖屏）依這個比例縮放 |

元件裡不要寫死顏色，一律用變數。這樣使用者改一個變數就能換整套顏色：

```css
:root[data-theme='dark'] { --accent: #B8F0FF; }
```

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

公開的 `data-part`：app-icon、app-label、dock、dock-item、page-dots、widget、wallpaper、clock、date-line、tagline、glass-card、top-bar、button、list-row、switch、input、sheet、dialog、bubble、empty、loading、error、toast、tabs、badge、avatar。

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
