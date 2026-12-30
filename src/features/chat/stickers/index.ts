// 內建的表情包，圖由 scripts/art/stickers.mjs 產生。加一張：補圖，再到語言檔的 sticker.art 寫上名稱。
const files = import.meta.glob<string>('./*.webp', { eager: true, query: '?url', import: 'default' })

export const STICKER_ART: Record<string, string> = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.slice(2, -5), url]))
/** 面板上的順序；沒列到的排後面。 */
const ORDER = ['hug', 'happy', 'love', 'kiss', 'shy', 'laugh', 'miss', 'pat', 'morning', 'night', 'ok', 'cheer', 'please', 'thanks', 'cry', 'hurt', 'angry', 'dots', 'what', 'shock', 'tired', 'sleepy', 'eat', 'peek', 'come', 'proud', 'party', 'bye']
const rank = (key: string): number => (ORDER.indexOf(key) + ORDER.length + 1) % (ORDER.length + 1)
export const ART_KEYS = Object.keys(STICKER_ART).sort((a, b) => rank(a) - rank(b))
