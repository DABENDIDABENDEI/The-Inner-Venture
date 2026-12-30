// 歌詞檔（LRC）：每行開頭是時間，翻譯是另一份時間一樣的。
import type { LyricLine } from '../types'

const STAMP = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g
/** 「作词 : xxx」這種製作名單不是歌詞，歌還沒開始唱就出現一大串。 */
const CREDIT = /^\s*[\u4e00-\u9fffA-Za-z/ ]{1,14}\s*[:：]\s*\S/

function readLines(lrc: string): LyricLine[] {
  return lrc.split(/\r?\n/).flatMap((line) => {
    const text = line.replace(STAMP, '').trim()
    return [...line.matchAll(STAMP)].map(([, m, s, ms = '0']) => ({ at: Number(m) * 60 + Number(s) + Number(`0.${ms}`), text }))
  }).sort((a, b) => a.at - b.at)
}

function withoutCredits(lines: LyricLine[]): LyricLine[] {
  const first = lines.findIndex((l) => l.text && !CREDIT.test(l.text))
  return first > 0 ? lines.slice(first) : lines
}

/** 沒有時間的純文字歌詞沒辦法跟著走，當作沒有。 */
export function parseLrc(lrc: string, translated = ''): LyricLine[] {
  const subs = new Map(readLines(translated).filter((l) => l.text).map((l) => [l.at.toFixed(2), l.text]))
  return withoutCredits(readLines(lrc).filter((l) => l.text)).map((l) => {
    const sub = subs.get(l.at.toFixed(2))
    return sub && sub !== l.text ? { ...l, sub } : l
  })
}
