// 一篇隨筆變成聊天裡的小卡。
import type { ShareCard } from '@/core/feature'
import { i18n } from '@/core/i18n'
import type { Note } from '../types'

export const clip = (s: string, max: number): string => (s.length > max ? `${s.slice(0, max)}…` : s)
export const toCard = (n: Note): ShareCard => ({
  title: n.title, note: clip(n.body, 60), text: i18n.global.t('notes.links.shareText', { title: n.title, body: n.body }), link: { feature: 'notes', screen: 'edit', query: { id: n.id } },
})
