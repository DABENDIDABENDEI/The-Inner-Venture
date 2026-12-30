// 把模型寫的一整段變成要存的訊息：誰說了什麼、順手做了什麼。一對一和群聊都走這裡。
import { knownTags, parseReply, runActions } from '@/core/links'
import type { PromptContext } from '@/core/prompt'
import type { TalkExtra } from '@/core/feature'
import { splitBubbles } from '@/core/talk'
import type { ChatContact, NewMessage } from '../types'
import { whoIs } from './group'
import { IDEA_TAG } from './ideas'
import { readTurns, type Deed, type Turn } from './turns'

/** 回覆裡要拿掉的標記：各功能的動作，加上順便寫的回覆建議。 */
const tags = (): string[] => [...knownTags(), IDEA_TAG]

/** open：還在寫。 */
export function readReply(raw: string, contact: ChatContact, ctx: PromptContext, open = false): { lines: Turn[]; found: Deed[] } {
  const { char, user } = ctx.variables
  if (contact.members) return readTurns(raw, contact.members, tags(), user, open)
  const { text, found } = parseReply(raw, tags())
  return { lines: splitBubbles(text, [char, contact.name], ctx.mode === 'interact').map((line) => ({ text: line })), found }
}

const bubble = (text: string, turn: string, who?: string): NewMessage => ({ from: 'them', text, turn, ...(who ? { who } : {}) })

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
    out.push(...extras.map(({ text = '', ...x }) => ({ ...bubble(text, turn, deed.who), ...x })))
  }
  for (let i = 0; i <= lines.length; i++) {
    if (i) out.push(bubble(lines[i - 1].text, turn, lines[i - 1].who))
    for (const deed of deeds) if ((deed.at ?? lines.length) === i) await put(deed)
  }
  return out
}
