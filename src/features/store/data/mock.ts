import { collection } from '@/core/storage'
import type { StoreRepo } from './repo'
import type { SoonItem } from '../types'

const wishes = collection<{ id: string }>('store_wishes', [], () => undefined)
/** 即將推出的功能：在這裡補一列，名稱和一句話寫在語言檔 store.soon。空的就不顯示這一頁。 */
const soon: Omit<SoonItem, 'wished'>[] = []

const repo: StoreRepo = {
  async featured() { return { featureId: 'music' } },
  async soon() {
    const wanted = new Set((await wishes.list()).map((w) => w.id))
    return soon.map((s) => ({ ...s, wished: wanted.has(s.id) }))
  },
  async toggleWish(id) {
    const s = soon.find((x) => x.id === id)
    if (!s) throw new Error('not found')
    const wished = await wishes.update((rows) => {
      const i = rows.findIndex((w) => w.id === id)
      if (i >= 0) rows.splice(i, 1)
      else rows.push({ id })
      return i < 0
    })
    return { ...s, wished }
  },
}

export default repo
