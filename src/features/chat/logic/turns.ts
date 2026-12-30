// 群聊的回覆：「名字：內容」一行一句，拆成誰說了什麼、誰做了什麼。純函式。
import { parseReply } from '@/core/links'
import type { AgentStep } from '@/core/agent'
import type { TalkQuote } from '@/core/feature'
import type { Member } from '../types'
import { findMember } from './group'
import type { Sticker } from '../data/stickers'

/** steps：說完這裡用了哪些工具（Agent 模式），這時沒有 text。voice：這句是語音。cite：他寫的引用，找到是哪一句以後放進 quote。sticker：傳的是表情包，沒有 text。 */
export interface Turn { who?: string; text: string; steps?: AgentStep[]; voice?: boolean; cite?: string; quote?: TalkQuote; sticker?: Sticker }
/** at：說完第幾句之後做的。 */
export interface Deed { tag: string; text: string; who?: string; at?: number }
const MAX = 20
const HOLD = '\u0001'
/** 行首的名字，外面可能包著括號或星號。 */
const NAME = /^\s*[*_「『[【<（(]*\s*([^：:\n]{1,24}?)\s*[*_」』\]】>）)]*\s*[：:]\s*[*_]*\s*/

/** user：你的名字，替你說的話不要。open：還在寫，最後一行可能只有半個名字，先不顯示。 */
export function readTurns(raw: string, members: Member[], tags: string[], user = '', open = false): { lines: Turn[]; found: Deed[] } {
  const found: Deed[] = []
  // 標記先換成記號，裡面的換行和冒號才不會被當成有人說話。
  let text = raw.replace(/<(think|thinking)>[\s\S]*?(<\/\1>|$)/gi, '')
  if (tags.length) {
    text = text.replace(new RegExp(`<(${tags.join('|')})>([\\s\\S]*?)</\\1>`, 'gi'), (_, tag: string, body: string) => {
      found.push({ tag: tag.toLowerCase(), text: body.trim() })
      return `\n${HOLD}${found.length - 1}\n`
    })
  }
  text = parseReply(text, tags).text
  const rows = text.split('\n').map((l) => l.trim()).filter(Boolean)
  if (open && rows.length && !NAME.test(rows.at(-1)!) && members.some((m) => [m.name, m.nick].some((n) => n?.startsWith(rows.at(-1)!.replace(/^[*【[「]+/, ''))))) rows.pop()
  const lines: Turn[] = []
  let who: string | undefined
  let skip = false
  for (const row of rows) {
    if (row.startsWith(HOLD)) {
      const deed = found[Number(row.slice(1))]
      if (deed) Object.assign(deed, { who: skip ? undefined : who ?? members.find((m) => !m.muted)?.id, at: Math.min(lines.length, MAX) })
      continue
    }
    const name = NAME.exec(row)
    const speaker = name && findMember(members, name[1])
    if (speaker || (name && user && name[1].trim() === user)) {
      who = speaker?.id
      skip = !speaker || !!speaker.muted
    }
    const said = (speaker ? row.slice(name![0].length) : row).trim()
    if (said && !skip) lines.push({ who, text: said })
  }
  return { lines: settle(lines, members), found }
}

/** 一開頭沒寫名字的，算在接著說話的那位；整段都沒寫就算第一位能說話的。 */
function settle(lines: Turn[], members: Member[]): Turn[] {
  const first = lines.find((l) => l.who)?.who ?? members.find((m) => !m.muted)?.id
  return lines.slice(0, MAX).map((l) => ({ ...l, who: l.who ?? first }))
}
