import { collection } from '@/core/storage'
import type { StoreRepo } from './repo'
import type { SoonItem, ThemePack } from '../types'

const packs: ThemePack[] = [
  { id: 'mist', swatches: ['#FFC6DD', '#C9D8FF', '#1B2340'], state: 'using' },
  { id: 'dreamcore', swatches: ['#BFE8FF', '#FFF3B8', '#F7B8E6'], state: 'soon' },
  { id: 'dainty', swatches: ['#FFF7EF', '#F2D4C9', '#B98C7E'], state: 'soon' },
]

const wishes = collection<{ id: string }>('store_wishes', [], () => undefined)
const soon: Omit<SoonItem, 'wished'>[] = [
  { id: 'call', icon: 'phone' },
  { id: 'diary', icon: 'book' },
  { id: 'letters', icon: 'send' },
]

const repo: StoreRepo = {
  async featured() { return { featureId: 'music' } },
  async packs() { return packs.map((p) => ({ ...p, swatches: [...p.swatches] })) },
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
