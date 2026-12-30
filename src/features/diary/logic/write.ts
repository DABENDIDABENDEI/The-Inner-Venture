// 請他寫一頁：給他看最近幾頁，拿回他寫的內容、寫在你日記旁邊的字，和還給你時說的話。
import { cleanText, looseJson, looseRows, type LooseRow } from '@/core/ai'
import { i18n } from '@/core/i18n'
import { callMe, meFor } from '@/core/identity'
import { HANDS, hasPen, INKS, PAPERS, plainText, readPen, readSheet, setPen, STICKERS, TAPES, type Sticker } from '@/core/paper'
import { speakAs } from '@/core/prompt'
import { wording } from '@/core/wording'
import { COVERS, type DiaryBook, type DiaryPage, type HisPage } from '../types'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`diary.${key}`, args)
const TOKENS = 3000
const RECENT = 6
const pad = (n: number): string => String(n).padStart(2, '0')
export const stamp = (at: number): string => { const d = new Date(at); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}` }

/** 一頁寫給 AI 看。user：他怎麼叫你。 */
export function pageText(p: DiaryPage, user: string, max = 1200): string {
  const [writer, reader] = p.by === 'me' ? [user, t('ai.you')] : [t('ai.you'), user]
  const head = [writer, stamp(p.at), p.weather, p.mood].filter(Boolean).join(' · ')
  return [`[${head}]`, p.text.slice(0, max),
    ...(p.tucked ? [t('ai.tuckedLine', { text: p.tucked })] : []),
    ...p.notes.map((n) => t('ai.noteLine', { who: reader, quote: n.quote ?? '', text: n.text })),
  ].join('\n')
}
/** 他讀得到的：交給他的、他自己寫的。範例不算。 */
export const known = (pages: DiaryPage[]): DiaryPage[] => pages.filter((p) => !p.sample && (p.by === 'him' || p.given))

const lines = (v: unknown, max: number): string => (typeof v === 'string' ? v.replace(/[^\S\n]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim().slice(0, max) : '')
const inList = <T extends string>(all: readonly T[], v: unknown): T | undefined => all.find((x) => x === v)
const objectAt = (v: unknown): LooseRow => (v && typeof v === 'object' ? v as LooseRow : {})
const stickersOf = (v: unknown): Sticker[] => [...new Set((Array.isArray(v) ? v : [v]).flatMap((x) => inList(STICKERS, x) ?? []))].slice(0, 2)

/** first：第一次寫，連封面和內頁一起布置。 */
export function readPage(raw: string, book: DiaryBook, first: boolean): HisPage | undefined {
  const data = looseJson(raw)
  // 沒照格式寫，但看得出來是一篇日記時照收。
  const text = lines(data.text, 2400) || (raw.includes('{') ? '' : lines(raw, 2400))
  if (!text) return
  const look = objectAt(data.look)
  const title = cleanText(data.title, 16)
  const cover = inList(COVERS, data.cover)
  const [front] = stickersOf(data.front)
  const [weather, mood, tucked] = [cleanText(data.weather, 12), cleanText(data.mood, 14), cleanText(data.tucked, 120)]
  return {
    text, stickers: stickersOf(data.stickers), say: lines(data.say, 160),
    ...(weather ? { weather } : {}), ...(mood ? { mood } : {}), ...(tucked ? { tucked } : {}),
    notes: looseRows(data.notes).slice(0, 4).flatMap((r) => { const said = cleanText(r.text, 80); return said ? [{ quote: cleanText(r.quote, 40), text: said }] : [] }),
    ...(first ? { book: { ...(title ? { title } : {}), ...(cover ? { cover } : {}), ...(front ? { sticker: front } : {}), sheet: readSheet(look, book.sheet) } } : {}),
  }
}

/** 讓他寫。用一次 API。 */
export async function hisPage(book: DiaryBook, pages: DiaryPage[], now = Date.now()): Promise<HisPage> {
  const user = callMe(await meFor({ characterId: book.id }))
  const first = !book.adorned
  const past = known(pages).slice(-RECENT)
  const pen = !hasPen(book.id)
  const shape = {
    ...(first ? { title: '…', cover: COVERS[0], front: STICKERS[0], look: { paper: PAPERS[0], tape: TAPES[1], ...(pen ? { hand: HANDS[0], ink: INKS[0] } : {}) } } : {}),
    weather: '…', mood: '…', stickers: [STICKERS[1]], text: '…\n…', notes: [{ quote: '…', text: '…' }], tucked: '', say: '…',
  }
  const task = [
    wording('diary.ai.task', { user, now: stamp(now) }),
    ...(past.length ? [wording('diary.ai.pages', { user, pages: past.map((p) => pageText(p, user)).join('\n\n') })] : [wording('diary.ai.empty', { user })]),
    ...(first ? [wording('diary.ai.adorn', { user }), t('ai.options', { covers: COVERS.join(', '), papers: PAPERS.join(', '), tapes: TAPES.join(', '), hands: HANDS.join(', '), inks: INKS.join(', ') })] : []),
    t('ai.json', { stickers: STICKERS.join(', ') }), JSON.stringify(shape),
  ].join('\n')
  const raw = await speakAs(book.id, task, undefined, TOKENS)
  const page = readPage(raw, book, first)
  if (!page) throw new Error('Empty reply')
  if (first && pen) setPen(book.id, readPen(objectAt(looseJson(raw).look)))
  return page
}
export const clip = (s: string, max: number): string => { const x = plainText(s).replace(/\s*\n\s*/g, ' '); return x.length > max ? `${x.slice(0, max)}…` : x }
