// 群聊的提示詞：每位成員的角色卡、各自和你的私聊、大家的聊天記錄（每句前面寫名字）。
// 一次請求由所有成員一起說，所以要交代清楚誰是誰、誰知道什麼、回覆要怎麼標名字。
import { isUsable, loadRepo } from '@/core/feature'
import { callMe, meFor } from '@/core/identity'
import { abilityText, lifeText, type Reach } from '@/core/links'
import { wording } from '@/core/wording'
import { callMember, deeds, getCard, getEntries, getPreset, historyLine, nowText, sections, type GroupMember, type PromptCard, type PromptThread } from './context'
import { memoryText } from './memories'
import { featureSlots, fillNames, hasSlot } from './slots'
import type { PromptContext, TemplateBlock } from './types'

/** 所有成員的資料加起來大約用這麼多字，人多時每個人短一點。 */
const CARDS = 14_000
const EXAMPLES = 2400
/** 每位成員帶幾句最近的私聊。 */
const PRIVATE = 10
const PRIVATE_LINE = 120

interface Seat { member: GroupMember; card?: PromptCard }

function cardText({ member, card }: Seat, user: string, room: number): string {
  const name = callMember(member)
  const fill = (text?: string): string => fillNames(text ?? '', { char: name, user }).trim()
  const about = card ? sections([['name', member.nick ? `${name}（${card.name}）` : card.name], ['tagline', fill(card.tagline)], ['description', fill(card.description)], ['personality', fill(card.personality)], ['scenario', fill(card.scenario)]]) : ''
  const muted = member.muted ? `\n${wording('prompt.group.muted', { char: name })}` : ''
  return `【${name}】\n${about.slice(0, room)}${muted}`
}

function exampleText({ member, card }: Seat, user: string, room: number): string {
  const text = fillNames(card?.examples ?? '', { char: callMember(member), user }).trim().slice(0, room)
  return text && `【${callMember(member)}】\n${text}`
}

type Private = PromptThread & { contact: { bond?: { name: string; feeling: string } } }
/** 一位成員和你私下的事：記得的、怎麼看你、最近幾句。 */
async function privateText(member: GroupMember, user: string): Promise<string> {
  const chat = await loadRepo<{ latestWith(id: string): Promise<Private | undefined> }>('chat')
  const found = await chat.latestWith(member.id)
  if (!found) return ''
  const name = callMember(member)
  const { bond } = found.contact
  const lines = found.messages.filter((m) => m.text).slice(-PRIVATE).map((m) => `${m.from === 'me' ? user : name}：${m.text.replace(/\s+/g, ' ').slice(0, PRIVATE_LINE)}`)
  const parts = [memoryText(found.contact, found.messages), [bond?.name, bond?.feeling].filter(Boolean).join('：'), lines.length ? `${wording('prompt.group.recent')}\n${lines.join('\n')}` : ''].filter(Boolean)
  return parts.length ? `【${name}】\n${parts.join('\n')}` : ''
}
async function recallText(members: GroupMember[], user: string): Promise<string> {
  if (!isUsable('chat')) return ''
  const parts = (await Promise.all(members.map((m) => privateText(m, user).catch(() => '')))).filter(Boolean)
  return parts.length ? `${wording('prompt.group.recall', { user })}\n${parts.join('\n')}` : ''
}

interface Names { group: string; names: string; user: string }
/** 沒選提示詞組時用內建的；選了就用那一組，後面補上群聊一定要有的規則。 */
async function blocksFor(presetId: string | undefined, n: Names): Promise<{ name: string; blocks: TemplateBlock[] }> {
  const block = (title: string, text: string): TemplateBlock => ({ title, role: 'system', on: true, text })
  const rules = [block('', wording('prompt.group.style', { names: n.names, user: n.user })), block('', '{{abilities}}')]
  const last = block('', wording('prompt.group.final', { names: n.names, user: n.user }))
  if (presetId) {
    const preset = await getPreset(presetId, true)
    const history = hasSlot(preset.blocks, 'history') ? [] : [block('', '{{history}}')]
    return { name: preset.name, blocks: [...preset.blocks, rules[0], ...history, last] }
  }
  const slots = ['worldbook', 'char_card', 'examples', 'persona', 'memory', 'notes', 'life', 'time'].map((s) => block('', `{{${s}}}`))
  return { name: '', blocks: [block('', wording('prompt.group.scene', { group: n.group, names: n.names, user: n.user })), ...slots, ...rules, block('', '{{history}}'), last] }
}

export async function groupContext({ contact, messages }: PromptThread, reach: Reach): Promise<PromptContext> {
  const members = contact.members ?? []
  const [cards, me, entries] = await Promise.all([Promise.all(members.map((m) => getCard(m.id))), meFor(contact), getEntries(contact)])
  const seats: Seat[] = members.map((member, i) => ({ member, card: cards[i] }))
  const user = callMe(me)
  const speaking = members.filter((m) => !m.muted)
  const names = (speaking.length ? speaking : members).map(callMember).join('、')
  const nameOf = (id?: string): string => (id === 'me' ? user : callMember([...members, ...contact.left ?? []].find((m) => m.id === id)))
  // 標記照慣例要有一位角色；誰做的，執行時再換成說話的那位。
  const link = { chatId: contact.id, personaId: me?.id, charName: names, userName: user }
  const [life, own, abilities, preset, recall] = await Promise.all([
    lifeText(link, contact.links, 'group'), featureSlots(link), abilityText({ ...link, characterId: members[0]?.id }, contact.links, reach === 'all' ? 'group' : reach, deeds(messages)),
    blocksFor(contact.presetId, { group: contact.name, names, user }), contact.recall === false ? '' : recallText(members, user),
  ])
  const memory = memoryText(contact, messages)
  const room = Math.floor(CARDS / Math.max(1, members.length))
  const examples = seats.map((s) => exampleText(s, user, Math.floor(EXAMPLES / Math.max(1, members.length)))).filter(Boolean).join('\n')
  return {
    chatId: contact.id, blocks: preset.blocks, preset: preset.name, mode: 'online', group: contact.name, entries,
    // 每句前面寫名字，他們才分得出是誰說的。
    history: messages.map((m) => {
      const line = historyLine(m, nameOf)
      const who = m.from === 'me' ? user : nameOf(m.who)
      return m.event || m.call || !line.content || !who ? line : { ...line, content: `${who}：${line.content}` }
    }).filter((h) => h.content),
    variables: {
      ...own, char: names, user,
      char_card: `${wording('prompt.group.cards')}\n${seats.map((s) => cardText(s, user, room)).join('\n\n')}`,
      examples: examples && `${wording('prompt.examples', { char: names })}\n${examples}`,
      persona: me ? `${wording('prompt.persona', { user })}\n${sections([['name', me.name], ['bio', me.bio]])}` : '',
      memory: [memory && `${wording('prompt.memory')}\n${memory}`, recall].filter(Boolean).join('\n\n'),
      life: life && `${wording('prompt.life', { user })}\n${life}`,
      time: nowText(messages, user), abilities: abilities && `${abilities}\n${wording('prompt.group.tags')}`,
    },
  }
}
