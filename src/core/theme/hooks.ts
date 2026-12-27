// 公開的掛鉤清單：使用者的美化 CSS 可以依賴這些名稱。改名時舊名稱至少保留一個大版本。
// tests/theming.test.ts 會檢查每個 data-part 都真的出現在某個元件裡。
export const PUBLIC_PARTS = [
  'app-icon', 'app-label', 'dock', 'dock-item', 'page-dots', 'widget', 'wallpaper',
  'clock', 'date-line',
  'glass-card', 'top-bar', 'button', 'list-row', 'switch', 'input', 'sheet', 'dialog',
  'bubble', 'empty', 'loading', 'error', 'toast', 'tabs', 'badge', 'avatar',
  'chat-row', 'chat-face', 'chat-backdrop', 'chat-status',
] as const

export const PUBLIC_ATTRS = ['data-screen', 'data-feature', 'data-part', 'data-role', 'data-state', 'data-chat', 'data-side', 'data-bubble', 'data-frame'] as const
