// 他怎麼看你們，和你們的小本子。他寫的是文字，這裡讀懂它，算出新的內容。純函式。
import type { Bond, Note } from '../types'

const PAST = 12
const NOTES = 60

/** 第一行是他覺得的關係，後面是他的想法。只有一行時：短的當關係，長的當想法。 */
export function readBond(text: string): Pick<Bond, 'name' | 'feeling'> {
  const [first = '', ...rest] = text.split('\n').map((l) => l.replace(/^\s*(?:关系|關係|想法)\s*[：:]\s*/, '').trim()).filter(Boolean)
  return rest.length || first.length <= 20 ? { name: first.replace(/^[「『"']|[」』"'。]$/g, '').slice(0, 24), feeling: rest.join('\n').slice(0, 400) } : { name: '', feeling: first.slice(0, 400) }
}

/** 關係的說法換了，舊的就收進 past；只換想法不算。 */
export function setBond(old: Bond | undefined, next: Omit<Bond, 'past'>): Bond {
  const past = old?.name && old.name !== next.name ? [...(old.past ?? []), { name: old.name, at: old.at }].slice(-PAST) : old?.past
  return past?.length ? { ...next, past } : next
}
/** 他寫來的：只寫了一半時，另一半留著原本的。 */
export function nextBond(old: Bond | undefined, text: string, now = Date.now()): Bond | undefined {
  const { name, feeling } = readBond(text)
  return name || feeling ? setBond(old, { name: name || old?.name || '', feeling: feeling || old?.feeling || '', at: now }) : old
}

const same = (a: string, b: string): boolean => a.replace(/[\s，。、！!,.~～]/g, '') === b.replace(/[\s，。、！!,.~～]/g, '')
/** 他要劃掉時不一定一字不差，找不到一樣的就找包含的。 */
const find = (notes: Note[], text: string): Note | undefined => notes.find((n) => same(n.text, text)) ?? notes.find((n) => text.length > 1 && (n.text.includes(text) || text.includes(n.text)))

/** 一行一件：直接寫＝多記一件，「完成：」＝做到了，「划掉：」＝不算數了。已經有的不重複記。 */
export function nextNotes(old: Note[] = [], text: string, by: Note['by'], newId: () => string, now = Date.now()): Note[] {
  let notes = old.map((n) => ({ ...n }))
  for (const raw of text.split('\n')) {
    const line = raw.replace(/^\s*(?:[-*•·]|\d+[.、)])\s*/, '').trim()
    if (!line || /^(?:无|無|没有|沒有)[。.]?$/.test(line)) continue
    const [, mark, body] = /^(完成|划掉|劃掉)\s*[：:]\s*(.+)$/.exec(line) ?? []
    const hit = find(notes, body ?? line)
    if (mark === '完成') { if (hit) hit.done = true } else if (mark) notes = notes.filter((n) => n !== hit)
    else if (!notes.some((n) => same(n.text, line))) notes.push({ id: newId(), text: line.slice(0, 80), by, at: now })
  }
  return notes.slice(-NOTES)
}

/** 放進提示詞的那幾行：還沒做的全寫，做到的只留最近三件。mine：你寫的要說清楚是你寫的，裡面的「他」「我」才不會認錯。 */
export function noteLines(notes: Note[] = [], done: (text: string) => string, mine: (text: string) => string = (x) => x): string[] {
  const text = (n: Note): string => (n.by === 'me' ? mine(n.text) : n.text)
  return [...notes.filter((n) => !n.done).map((n) => `- ${text(n)}`), ...notes.filter((n) => n.done).slice(-3).map((n) => `- ${done(text(n))}`)]
}
