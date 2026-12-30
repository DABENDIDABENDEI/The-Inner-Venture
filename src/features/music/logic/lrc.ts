// 歌詞檔（LRC）：每行開頭是時間，翻譯是另一份時間一樣的。
import type { LyricLine } from '../types'

const STAMP = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g
/** 「作词 : xxx」這種製作名單不是歌詞，歌還沒開始唱就出現一大串。 */
const CREDIT = /^\s*[\u4e00-\u9fffA-Za-z/ ]{1,14}\s*[:：]\s*\S/
/** 名單也常常排在歌尾或夾在中間，這時冒號前面要是分工的名稱才算，免得拿掉「你说：别走」這種歌詞。 */
const ROLE = /^(?:作?词|作?曲|鼓|OP|SP|ISRC)(?:\s.*)?$|编曲|编写|制作|监制|录音|混音|母带|和声|和音|合声|配唱|人声|音频|剪辑|后期|工程|吉他|吉它|贝斯|贝司|键盘|钢琴|弦乐|提琴|鼓手|打击乐|萨克斯|二胡|笛子|古筝|琵琶|乐队|乐团|演奏|出品|发行|营销|推广|宣传|统筹|策划|企划|项目|封面|视觉|美术|设计|版权|厂牌|文案|producer|composer|lyric|arrang|mixing|mastering|vocal|guitar|drums|piano|strings|publish|record|engineer/i
const LABEL = /^(.{1,40}?)\s*[:：]\s*\S/
const isRole = (text: string): boolean => ROLE.test(LABEL.exec(text)?.[1] ?? '') || /^[（(【]?\s*未经.*(?:许可|授权)/.test(text)

function readLines(lrc: string): LyricLine[] {
  return lrc.split(/\r?\n/).flatMap((line) => {
    const text = line.replace(STAMP, '').trim()
    return [...line.matchAll(STAMP)].map(([, m, s, ms = '0']) => ({ at: Number(m) * 60 + Number(s) + Number(`0.${ms}`), text }))
  }).sort((a, b) => a.at - b.at)
}

function withoutCredits(lines: LyricLine[]): LyricLine[] {
  const first = lines.findIndex((l) => !CREDIT.test(l.text))
  return lines.slice(Math.max(0, first)).filter((l) => !isRole(l.text))
}

/** 沒有時間的純文字歌詞沒辦法跟著走，當作沒有。 */
export function parseLrc(lrc: string, translated = ''): LyricLine[] {
  const subs = new Map(readLines(translated).filter((l) => l.text).map((l) => [l.at.toFixed(2), l.text]))
  return withoutCredits(readLines(lrc).filter((l) => l.text)).map((l) => {
    const sub = subs.get(l.at.toFixed(2))
    return sub && sub !== l.text ? { ...l, sub } : l
  })
}
