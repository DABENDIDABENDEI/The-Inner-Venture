// 念之前先整理文字：只留說得出口的。純函式。
const ASIDE = /（[^（）]*）|\([^()]*\)|\*[^*\n]+\*|【[^【】]*】/g
const EMOJI = /\p{Extended_Pictographic}|\p{Emoji_Modifier}|\uFE0F|\u200D/gu

/** 動作、括號裡的話、表情符號不念。 */
export const spoken = (text: string): string => text.replace(/\*\*/g, '').replace(ASIDE, ' ').replace(EMOJI, '').replace(/[*_~`#>「」『』"“”]/g, '').replace(/\s+/g, ' ').trim()

/** 一句一句切開，邊寫邊念。rest 是還沒說完的那一句。太短的併到下一句，免得一頓一頓。 */
export function sentences(text: string, short = 4): { done: string[]; rest: string } {
  const done: string[] = []
  let held = ''
  let at = 0
  for (const m of text.matchAll(/[^。！？!?…\n]*[。！？!?…\n]+[」』”"）)]*/g)) {
    held += m[0]
    at = m.index + m[0].length
    if (held.trim().length >= short) { done.push(held.trim()); held = '' }
  }
  return { done, rest: held + text.slice(at) }
}
/** 念這段大概幾秒。 */
export const secondsOf = (text: string, speed = 1): number => Math.max(1, Math.round(spoken(text).length / (4.2 * speed)))
