import { ref, watch } from 'vue'
import { readImage, stageImage } from '@/core/storage'

const maxEdge = 768
const MB = 1024 * 1024
const GIF_MAX = 5 * MB

async function keep(blob: Blob) {
  const digest = crypto.subtle && await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())
  const bytes = digest ? new Uint8Array(digest) : crypto.getRandomValues(new Uint8Array(16))
  const id = Array.from(bytes, (n) => n.toString(16).padStart(2, '0')).join('')
  return { id, release: stageImage(id, blob) }
}

/** 先在記憶體預覽，儲存角色或書時才將去除原始中繼資料的圖寫入資料庫。edge：最長邊縮到多少，鋪滿整個畫面的圖要大一點。gif：也收 GIF，原檔留著才會動，所以不能超過 5 MB。 */
export async function prepareImage(file: File, edge = maxEdge, gif = false) {
  if (gif && file.type === 'image/gif') {
    if (file.size > GIF_MAX) throw new Error('Invalid file')
    // 打得開才收。
    ;(await createImageBitmap(file)).close()
    return keep(new Blob([await file.arrayBuffer()], { type: file.type }))
  }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 12 * MB) {
    throw new Error('Invalid file')
  }
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  try {
    const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  } finally {
    bitmap.close()
  }
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((out) => out ? resolve(out) : reject(new Error('Image encoding failed')), 'image/webp', 0.88)
  })
  return keep(blob)
}

export function useAssetUrl(getId: () => string | undefined) {
  const url = ref('')
  watch(getId, async (id, _, cleanup) => {
    url.value = ''
    if (!id) return
    let active = true
    let src = ''
    cleanup(() => {
      active = false
      if (src) URL.revokeObjectURL(src)
    })
    try {
      const blob = await readImage(id)
      if (!active || !blob) return
      src = URL.createObjectURL(blob)
      const img = new Image()
      img.src = src
      await img.decode()
      if (active) url.value = src
    } catch { /* 圖片無法讀取時保留預設封面或漸層。 */ }
  }, { immediate: true })
  return url
}
