// 隨筆和聊天：預設他看不到，要分享才知道；也可以在聊天設定裡讓他讀最近幾篇。
import { loadRepo, type ChatExtension } from '@/core/feature'
import { i18n } from '@/core/i18n'
import type { NotesRepo } from './data/repo'
import type { Note } from './types'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`notes.links.${key}`, args)
const list = async (): Promise<Note[]> => (await loadRepo<NotesRepo>('notes')).list()
const clip = (s: string, max: number): string => (s.length > max ? `${s.slice(0, max)}…` : s)

export const chat: ChatExtension = {
  knows: [{
    id: 'recent', label: 'notes.links.recent', short: 'notes.links.recentShort', icon: 'edit', defaultOn: false,
    build: async () => {
      const rows = (await list()).slice(0, 3).map((n) => `「${n.title}」${clip(n.body, 200)}`)
      return rows.length ? `${t('recentText')}\n${rows.join('\n')}` : ''
    },
  }],
  shares: [{
    id: 'note', label: 'notes.links.share', icon: 'edit',
    list: async () => (await list()).slice(0, 20).map((n) => ({
      title: n.title, note: clip(n.body, 60), text: t('shareText', { title: n.title, body: n.body }), link: { feature: 'notes', screen: 'edit', query: { id: n.id } },
    })),
  }],
}
