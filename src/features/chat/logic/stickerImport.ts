// 一次加很多張表情：從圖片檔、從「名稱 網址」的清單，還有請 AI 看圖取名。
import { prepareImage } from '@/core/assets'
import { askOnce } from '@/core/prompt'
import { newId, readImage } from '@/core/storage'
import { wording } from '@/core/wording'
import type { Sticker } from '../data/stickers'

/** 表情在聊天裡不大，存小一點。 */
const EDGE = 320
const LOOK = 256
const BATCH = 6
const NAME = 12
const WAIT = 10_000

/** 相機和截圖自動取的檔名沒有意義，留空讓使用者（或 AI）取。 */
export function nameFromFile(file: string): string {
  const name = file.replace(/\.\w+$/, '').replace(/[_\s]+/g, ' ').trim()
  const noise = /^(?:img|image|dsc|photo|pic|screenshot|screen shot|wx|mm|微信|截[圖图屏]|螢幕|屏幕|照片|圖片|图片|未命名|下[載载]|download|sticker|file)?[\s\d().,:-]*(?:am|pm)?$/i
  const plain = /[^\w\s().-]/.test(name) || (/^[a-z][a-z !?']*$/i.test(name) && name.length <= NAME)
  return !plain || noise.test(name) || /^(?:微信图片|mmexport|截图|截圖|螢幕|屏幕)/i.test(name) ? '' : name.slice(0, NAME)
}

export interface Added { items: Sticker[]; failed: number; release: () => void }
type Step = (n: number, all: number) => void

/** 存進資料庫以後要呼叫 release。 */
export async function fromFiles(files: File[], step: Step): Promise<Added> {
  const items: Sticker[] = []
  const kept: (() => void)[] = []
  for (const [i, file] of files.entries()) {
    step(i + 1, files.length)
    const image = await prepareImage(file, EDGE, true).catch(() => undefined)
    if (!image) continue
    kept.push(image.release)
    if (!items.some((x) => x.imageId === image.id)) items.push({ id: newId(), name: nameFromFile(file.name), imageId: image.id })
  }
  return { items, failed: files.length - kept.length, release: () => kept.forEach((f) => f()) }
}

/** 一行一個：「名稱 網址」「名稱：網址」「名稱|網址」，或只有網址。 */
export function readList(text: string): { name: string; url: string }[] {
  const rows = text.split('\n').flatMap((line) => {
    const url = /https?:\/\/[^\s"'<>|｜，、：；）)]+/i.exec(line)?.[0]
    if (!url) return []
    const name = line.replace(url, ' ').replace(/[\s|｜:：,，;；"'「」[\]()（）=-]+/g, ' ').trim()
    return [{ url, name: name.slice(0, NAME) }]
  })
  return rows.filter((r, i) => rows.findIndex((x) => x.url === r.url) === i)
}
/** 抓得下來就存在這台裝置，離線也看得到；網站不給抓的只記網址。 */
async function fetchOne({ name, url }: { name: string; url: string }): Promise<{ item: Sticker; release?: () => void }> {
  const id = newId()
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(WAIT), referrerPolicy: 'no-referrer', credentials: 'omit' })
    if (!res.ok) throw new Error('Unavailable')
    const blob = await res.blob()
    const image = await prepareImage(new File([blob], name, { type: blob.type }), EDGE, true)
    return { item: { id, name, imageId: image.id }, release: image.release }
  } catch {
    return { item: { id, name, url } }
  }
}
export async function fromList(rows: { name: string; url: string }[], step: Step): Promise<Added & { linked: number }> {
  const out: Awaited<ReturnType<typeof fetchOne>>[] = []
  for (let i = 0; i < rows.length; i += BATCH) {
    step(Math.min(i + BATCH, rows.length), rows.length)
    out.push(...await Promise.all(rows.slice(i, i + BATCH).map(fetchOne)))
  }
  return { items: out.map((x) => x.item), failed: 0, linked: out.filter((x) => x.item.url).length, release: () => out.forEach((x) => x.release?.()) }
}

/** 給 AI 看的是縮小的靜態圖：動圖不是每一家都收，也省用量。 */
async function still(id: string): Promise<{ id: string; release: () => void } | undefined> {
  const blob = await readImage(id)
  return blob && prepareImage(new File([blob], id, { type: 'image/png' }), LOOK).catch(() => undefined)
}
/** 「1. 抱抱」→ 第 1 張叫抱抱。 */
export function readNames(text: string): Map<number, string> {
  return new Map(text.split('\n').flatMap((line) => {
    const [, n, name] = /^\s*(\d+)\s*[.、:：)）]\s*(.+?)\s*$/.exec(line) ?? []
    const clean = name?.replace(/^[「『"“*]+|[」』"”*。.]+$/g, '').trim().slice(0, NAME)
    return clean ? [[Number(n), clean] as const] : []
  }))
}
/** 看圖取名，一批一批來；每批好了就回報，中途失敗時前面的都留著。 */
export async function nameByAi(list: Sticker[], onNamed: (names: Map<string, string>) => Promise<void>, step: Step): Promise<void> {
  for (let i = 0; i < list.length; i += BATCH) {
    step(Math.min(i + BATCH, list.length), list.length)
    const seen = (await Promise.all(list.slice(i, i + BATCH).map(async (x) => ({ x, image: await still(x.imageId!) })))).filter((r) => r.image)
    if (!seen.length) continue
    try {
      const names = readNames(await askOnce(wording('chat.sticker.naming'), seen.map((_, n) => `${n + 1}.`).join('\n'), {}, seen.map((r) => r.image!.id)))
      await onNamed(new Map(seen.flatMap(({ x }, n) => { const name = names.get(n + 1); return name ? [[x.id, name] as const] : [] })))
    } finally {
      seen.forEach((r) => r.image!.release())
    }
  }
}
