import type { PhotoRepo } from './repo'
import type { Photo } from '../types'

const photos: Photo[] = [
  { id: 'p1', tone: 0, caption: '下班路上的晚霞', date: '12.08', by: 'me' },
  { id: 'p2', tone: 1, caption: '他拍的水族馆', date: '12.06', by: 'them' },
  { id: 'p3', tone: 2, caption: '凌晨四点的路灯', date: '12.03', by: 'me' },
  { id: 'p4', tone: 3, caption: '海边的风', date: '11.29', by: 'them' },
  { id: 'p5', tone: 4, caption: '猫咪睡着了', date: '11.24', by: 'me' },
  { id: 'p6', tone: 5, caption: '一起看过的月亮', date: '11.20', by: 'them' },
  { id: 'p7', tone: 1, caption: '雨天的窗', date: '11.15', by: 'me' },
]

const repo: PhotoRepo = {
  async list() { return photos.map((p) => ({ ...p })) },
  async add(src, caption) {
    const d = new Date()
    const p: Photo = { id: `p${Date.now()}`, src, tone: photos.length % 6, caption, date: `${d.getMonth() + 1}.${String(d.getDate()).padStart(2, '0')}`, by: 'me' }
    photos.unshift(p)
    return { ...p }
  },
  async remove(id) {
    const i = photos.findIndex((p) => p.id === id)
    if (i >= 0) photos.splice(i, 1)
  },
}

export default repo
