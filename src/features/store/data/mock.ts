import type { StoreRepo } from './repo'
import type { SoonItem, ThemePack } from '../types'

const packs: ThemePack[] = [
  { id: 'mist', name: '雾夜', line: '默认主题', swatches: ['#FFC6DD', '#C9D8FF', '#1B2340'], state: 'using' },
  { id: 'dreamcore', name: '梦核', line: '泳池、走廊、渐变色', swatches: ['#BFE8FF', '#FFF3B8', '#F7B8E6'], state: 'soon' },
  { id: 'dainty', name: '秀气版', line: '细线条、奶油色、蝴蝶结', swatches: ['#FFF7EF', '#F2D4C9', '#B98C7E'], state: 'soon' },
]

const soon: SoonItem[] = [
  { id: 'call', name: '语音通话', icon: 'phone', line: '与角色语音通话', wishes: 128, wished: false },
  { id: 'diary', name: '交换日记', icon: 'book', line: '与角色交换日记', wishes: 86, wished: true },
  { id: 'weather', name: '天气', icon: 'cloud', line: '查看天气，角色可取得天气信息', wishes: 41, wished: false },
  { id: 'letters', name: '定时信件', icon: 'send', line: '在指定日期送达信件', wishes: 23, wished: false },
]

const repo: StoreRepo = {
  async featured() { return { featureId: 'music', line: '与角色一起听歌' } },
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
