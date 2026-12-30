// 交換的流程：你交給他 → 過一陣子他寫好 → 還給你，並在聊天裡說一聲。畫面關掉也會做完；baby机 沒開著時，下次打開補上。
import { reactive } from 'vue'
import { aiReady } from '@/core/ai'
import { emit } from '@/core/events'
import { isUsable, loadRepo, type ShareCard } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { listCharacters } from '@/core/identity'
import type { DiaryRepo } from '../data/repo'
import type { DiaryPage, HisPage, Pace } from '../types'
import { clip, hisPage } from './write'

const MINUTE = 60_000
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`diary.${key}`, args)
export const diaryRepo = (): Promise<DiaryRepo> => loadRepo<DiaryRepo>('diary')
/** 誰正在寫、誰上次沒寫成。 */
export const writing = reactive<Record<string, boolean>>({})
export const failed = reactive<Record<string, boolean>>({})

/** 他寫好的時間。隔天的話，落在明天傍晚以後。 */
export function dueFor(pace: Pace, now = Date.now(), dice = Math.random()): number {
  if (pace === 'now') return now
  if (pace === 'soon') return now + Math.round((8 + dice * 37) * MINUTE)
  const d = new Date(now)
  d.setDate(d.getDate() + 1)
  return d.setHours(18, Math.round(dice * 240), 0, 0)
}

export const cardOf = (p: DiaryPage, n: number, name: string): ShareCard => ({
  title: t('card.title', { n }), note: p.by === 'him' ? t('card.his', { name }) : clip(p.text, 40), icon: 'diary',
  text: t(p.by === 'him' ? 'card.hisText' : 'card.myText', { text: p.text }), link: { feature: 'diary', screen: 'book', query: { with: p.characterId, page: p.id } },
})
async function told(id: string, page: DiaryPage, { say }: HisPage): Promise<void> {
  const [repo, cards] = await Promise.all([diaryRepo(), listCharacters()])
  const name = cards.find((c) => c.id === id)?.name ?? ''
  const n = (await repo.pages(id)).length
  emit('companion:tell', { characterId: id, text: say || t('back'), share: cardOf(page, n, name), notice: { from: 'diary', text: t('notice.back', { name }) } })
}

/** 他寫完還給你。text：他在聊天裡自己寫好的，就不用再問一次。 */
export async function finish(id: string, page: HisPage, quiet = false): Promise<DiaryPage | undefined> {
  const saved = await (await diaryRepo()).giveBack(id, page)
  if (saved && !quiet) await told(id, saved, page)
  return saved
}
/** 讓他現在寫。 */
export async function write(id: string): Promise<boolean> {
  if (writing[id] || !aiReady.value) return false
  const repo = await diaryRepo()
  const book = await repo.book(id)
  if (book?.holder !== 'him' || writing[id]) return false
  writing[id] = true
  failed[id] = false
  try {
    await finish(id, await hisPage(book, await repo.pages(id)))
    return true
  } catch (err) {
    console.warn('[diary] write failed', err)
    failed[id] = true
    return false
  } finally { writing[id] = false }
}

/** 交給他。設成馬上寫時就開始寫。 */
export async function handOver(id: string): Promise<void> {
  const repo = await diaryRepo()
  const book = await repo.book(id)
  if (!book) return
  await repo.hand(id, dueFor(book.pace))
  const page = (await repo.pages(id)).filter((p) => p.by === 'me').at(-1)
  if (page) emit('diary:written', { id: page.id })
  failed[id] = false
  if (book.pace === 'now') void write(id)
}

/** 沒寫成的話，隔久一點再試一次；試過兩次就等你自己按。 */
const tries = new Map<string, number>()
export async function check(now = Date.now()): Promise<void> {
  if (!isUsable('diary') || !aiReady.value) return
  for (const { book } of await (await diaryRepo()).books()) {
    const due = book.holder === 'him' && (book.dueAt ?? Infinity) + (tries.get(book.id) ?? 0) * 10 * MINUTE <= now
    if (!due || (tries.get(book.id) ?? 0) > 1 || writing[book.id]) continue
    if (await write(book.id)) tries.delete(book.id)
    else tries.set(book.id, (tries.get(book.id) ?? 0) + 1)
  }
}
