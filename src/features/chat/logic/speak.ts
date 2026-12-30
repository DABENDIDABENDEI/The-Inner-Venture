// 把模型寫的一整段變成要存的訊息：誰說了什麼、順手做了什麼。一對一和群聊都走這裡。
import { knownTags, parseReply, runActions } from '@/core/links'
import type { PromptContext } from '@/core/prompt'
import type { TalkExtra } from '@/core/feature'
import { splitBubbles } from '@/core/talk'
import { secondsOf } from '@/core/voice'
import type { ChatContact, ChatMessage, NewMessage } from '../types'
import { whoIs } from './group'
import { IDEA_TAG } from './ideas'
import { liftQuotes, markQuotes } from './quote'
import { liftSticker, markStickers, sentSticker } from './sticker'
import { readTurns, type Deed, type Turn } from './turns'

/** 回覆裡要拿掉的標記：各功能的動作，加上順便寫的回覆建議。 */
const tags = (): string[] => [...knownTags(), IDEA_TAG]

const SOUND = '\u0002'
const VOICE = /<voice>([\s\S]*?)<\/voice>/gi
/** 語音先換成自成一行的記號，才知道是第幾句。敘述式的互動模式和關掉語音的對話，就當成一般的話。 */
function markVoice(raw: string, on: boolean): string {
  return raw.replace(VOICE, (_, said: string) => (on ? `\n${SOUND}${said.replace(/\s+/g, ' ').trim()}\n` : said))
}
const spokenLine = ({ text, ...line }: Turn): Turn => (text.startsWith(SOUND) ? { ...line, text: text.slice(1).trim(), voice: true } : { ...line, text: text.replaceAll(SOUND, '') })

/** open：還在寫。 */
export function readReply(written: string, contact: ChatContact, ctx: PromptContext, open = false): { lines: Turn[]; found: Deed[] } {
  const { char, user } = ctx.variables
  const whole = ctx.mode === 'interact'
  const may = (tag: string): boolean => !whole && contact.links?.[`chat/${tag}`] !== false
  const raw = markStickers(markVoice(markQuotes(written, may('quote')), may('voice')), may('sticker'))
  const { lines, found } = contact.members ? readTurns(raw, contact.members, tags(), user, open) : solo(raw, [char, contact.name], whole)
  const said = liftQuotes(lines.map(spokenLine), open)
  return { lines: said.lines.map(liftSticker), found: found.map((d) => (d.at === undefined ? d : { ...d, at: said.at(d.at) })) }
}
function solo(raw: string, names: string[], whole: boolean): { lines: Turn[]; found: Deed[] } {
  const { text, found } = parseReply(raw, tags())
  return { lines: splitBubbles(text, names, whole).map((line) => ({ text: line })), found }
}

const bubble = (text: string, turn: string, who?: string): NewMessage => ({ from: 'them', text, turn, ...(who ? { who } : {}) })
const spoken = ({ text, who, voice, quote, sticker }: Turn, turn: string): NewMessage => ({ ...bubble(text, turn, who), ...(sticker ? sentSticker(sticker) : {}), ...(voice ? { voice: { seconds: secondsOf(text) } } : {}), ...(quote ? { quote } : {}) })

/** 還在寫的一句，先當成訊息顯示。 */
export const drafted = (line: Turn, i: number): ChatMessage => ({ ...spoken(line, 'writing'), id: `writing-${i}`, at: 0 })

/** 做一件事，回傳要顯示的字，和他順手多傳的（分享卡、拍一拍）。 */
async function carry(deed: Deed, contact: ChatContact, ctx: PromptContext): Promise<{ did: string[]; extras: TalkExtra[] }> {
  const extras: TalkExtra[] = []
  const speaker = whoIs(contact, deed.who)
  const did = await runActions([deed], {
    chatId: contact.id, characterId: speaker?.id ?? contact.characterId, personaId: contact.personaId,
    charName: speaker?.name ?? ctx.variables.char, userName: ctx.variables.user, post: (x) => extras.push(x),
  }, contact.links, contact.members ? 'group' : 'all')
  return { did, extras }
}

/** 照順序排好：做的事掛在說話的那則下面，多傳的放在說完那句的後面。 */
export async function toMessages({ lines, found }: { lines: Turn[]; found: Deed[] }, contact: ChatContact, ctx: PromptContext, turn: string): Promise<NewMessage[]> {
  const out: NewMessage[] = []
  const deeds = found.filter((d) => d.tag !== IDEA_TAG && (!contact.members || whoIs(contact, d.who)))
  async function put(deed: Deed): Promise<void> {
    const { did, extras } = await carry(deed, contact, ctx)
    if (did.length) {
      const said = out.filter((m) => m.who === deed.who && !m.event).at(-1)
      if (said) said.did = [...said.did ?? [], ...did]
      else out.push({ ...bubble('', turn, deed.who), did })
    }
    for (const { text = '', first, ...x } of extras) {
      const at = first ? out.findIndex((m) => m.who === deed.who) : -1
      out.splice(at < 0 ? out.length : at, 0, { ...bubble(text, turn, deed.who), ...x })
    }
  }
  for (let i = 0; i <= lines.length; i++) {
    if (i) out.push(spoken(lines[i - 1], turn))
    for (const deed of deeds) if ((deed.at ?? lines.length) === i) await put(deed)
  }
  return out
}
