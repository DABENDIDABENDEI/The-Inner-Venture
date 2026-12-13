import type { StoreRepo } from './repo'
import type { SoonItem, ThemePack } from '../types'

const packs: ThemePack[] = [
  { id: 'mist', name: '雾夜', line: '薄暮和水底，现在用的这套', swatches: ['#FFC6DD', '#C9D8FF', '#1B2340'], state: 'using' },
  { id: 'dreamcore', name: '梦核', line: '午后泳池、空走廊、发光的云', swatches: ['#BFE8FF', '#FFF3B8', '#F7B8E6'], state: 'soon' },
  { id: 'dainty', name: '秀气版', line: '细线条、奶油色、小小的蝴蝶结', swatches: ['#FFF7EF', '#F2D4C9', '#B98C7E'], state: 'soon' },
]

const soon: SoonItem[] = [
  { id: 'call', name: '语音通话', icon: 'phone', line: '睡不着的时候听他说话', wishes: 128, wished: false },
  { id: 'diary', name: '交换日记', icon: 'book', line: '你写一页，他回一页', wishes: 86, wished: true },
  { id: 'weather', name: '天气', icon: 'cloud', line: '你那边下雨的时候他会知道', wishes: 41, wished: false },
  { id: 'letters', name: '慢递信', icon: 'send', line: '写给一个月以后的你们', wishes: 23, wished: false },
]

const repo: StoreRepo = {
  async featured() { return { featureId: 'music', line: '和他一起听同一首歌' } },
  async packs() { return packs.map((p) => ({ ...p, swatches: [...p.swatches] })) },
  async soon() { return soon.map((s) => ({ ...s })) },
  async toggleWish(id) {
    const s = soon.find((x) => x.id === id)
    if (!s) throw new Error('not found')
    s.wished = !s.wished
    s.wishes += s.wished ? 1 : -1
    return { ...s }
  },
}

export default repo
