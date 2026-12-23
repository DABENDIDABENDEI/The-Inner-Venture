// 讀寫角色卡檔案：PNG（圖片裡夾帶資料）或 JSON。
import { readImage } from '@/core/storage'
import type { CardInput } from '../types'
import { fromBase64, isPng, readPngTexts, toBase64, writePngTexts } from './png'
import { fromSt, toSt, type Imported } from './stCard'

const LIMIT = 30 * 1024 * 1024

/** image：這張圖要不要當頭像。 */
export async function readCardFile(file: File): Promise<Imported & { image: boolean }> {
  if (file.size > LIMIT) throw new Error('Too large')
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (!isPng(bytes)) return { ...fromSt(JSON.parse(new TextDecoder().decode(bytes))), image: false }
  const texts = await readPngTexts(bytes)
  const raw = texts.ccv3 ?? texts.chara
  if (!raw) throw new Error('No card in image')
  return { ...fromSt(JSON.parse(fromBase64(raw))), image: true }
}

/** 頭像轉成 PNG；沒有頭像就畫一張淡淡的漸層，寫上名字。 */
async function picture(card: CardInput): Promise<Uint8Array> {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const blob = card.avatarId ? await readImage(card.avatarId) : undefined
  if (blob) {
    const bitmap = await createImageBitmap(blob)
    Object.assign(canvas, { width: bitmap.width, height: bitmap.height })
    ctx.drawImage(bitmap, 0, 0)
    bitmap.close()
  } else {
    Object.assign(canvas, { width: 512, height: 768 })
    const fill = ctx.createLinearGradient(0, 0, 512, 768)
    const hue = 210 + card.seed * 22
    fill.addColorStop(0, `hsl(${hue} 80% 88%)`)
    fill.addColorStop(1, `hsl(${hue + 20} 45% 42%)`)
    ctx.fillStyle = fill
    ctx.fillRect(0, 0, 512, 768)
    Object.assign(ctx, { fillStyle: 'white', font: '300 52px sans-serif', textAlign: 'center' })
    ctx.fillText(card.name, 256, 690, 460)
  }
  const png = await new Promise<Blob | null>((resolve) => { canvas.toBlob(resolve, 'image/png') })
  if (!png) throw new Error('Image encoding failed')
  return new Uint8Array(await png.arrayBuffer())
}

export async function writeCardFile(card: CardInput, book: unknown, kind: 'png' | 'json'): Promise<Blob> {
  if (kind === 'json') return new Blob([JSON.stringify(toSt(card, book, 2), null, 2)], { type: 'application/json' })
  const texts = { chara: toBase64(JSON.stringify(toSt(card, book, 2))), ccv3: toBase64(JSON.stringify(toSt(card, book, 3))) }
  return new Blob([writePngTexts(await picture(card), texts)], { type: 'image/png' })
}

export const fileName = (name: string, kind: string): string => `${name.replace(/[\\/:*?"<>|\s]+/g, '_') || 'card'}.${kind}`
