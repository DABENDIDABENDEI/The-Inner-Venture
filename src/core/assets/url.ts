// 圖片的網址。同一張圖只讀一次、大家共用：聊天裡每句話旁邊都是同一個頭像。
import { ref, watch } from 'vue'
import { readImage } from '@/core/storage'

interface Held { users: number; url: string; ready: Promise<string>; timer?: ReturnType<typeof setTimeout> }
/** id 是照內容算的，同一個 id 永遠是同一張圖。 */
const held = new Map<string, Held>()
/** 沒人用以後再留一下，切到下一頁又用到時不用重讀，頭像也不會先閃一下漸層。 */
const LINGER = 30_000

async function open(id: string): Promise<string> {
  const blob = await readImage(id)
  if (!blob) return ''
  const src = URL.createObjectURL(blob)
  const img = new Image()
  img.src = src
  try { await img.decode() } catch { URL.revokeObjectURL(src); return '' }
  return src
}
const forget = (id: string, item: Held): void => { if (held.get(id) === item) held.delete(id) }

function borrow(id: string): Held {
  const had = held.get(id)
  if (had) {
    clearTimeout(had.timer)
    had.users += 1
    return had
  }
  const item: Held = { users: 1, url: '', ready: open(id).catch(() => '') }
  held.set(id, item)
  // 讀不到的不記住，下次再試。
  void item.ready.then((url) => { item.url = url; if (!url) forget(id, item) })
  return item
}
function giveBack(id: string, item: Held): void {
  item.users -= 1
  if (item.users) return
  item.timer = setTimeout(() => {
    forget(id, item)
    void item.ready.then((url) => { if (url) URL.revokeObjectURL(url) })
  }, LINGER)
}

/** 圖片無法讀取時是空的，畫面保留預設封面或漸層。 */
export function useAssetUrl(getId: () => string | undefined) {
  const url = ref('')
  watch(getId, (id, _, cleanup) => {
    url.value = ''
    if (!id) return
    const item = borrow(id)
    let active = true
    cleanup(() => { active = false; giveBack(id, item) })
    url.value = item.url
    if (!item.url) void item.ready.then((src) => { if (active) url.value = src })
  }, { immediate: true })
  return url
}
