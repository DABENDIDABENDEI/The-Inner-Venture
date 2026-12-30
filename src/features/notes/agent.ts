// Agent 模式的隨筆工具：找以前寫的、替你寫一篇。看內容要先在聊天資訊裡打開「隨筆」。
import { loadRepo, type ToolDef } from '@/core/feature'
import { i18n } from '@/core/i18n'
import type { NotesRepo } from './data/repo'
import { clip, toCard } from './logic/card'

const MOST = 5
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`notes.agentTools.${key}`, args)
const repo = (): Promise<NotesRepo> => loadRepo<NotesRepo>('notes')

export const tools: ToolDef[] = [
  {
    name: 'notes_find', label: 'notes.agentTools.find', icon: 'book', guide: 'notes.agentTools.findGuide', kind: 'read', input: ['word?'], about: 'recent', defaultPermission: 'allow',
    run: async ({ word = '' }) => {
      const rows = (await (await repo()).list()).filter((n) => `${n.title}${n.body}`.includes(word)).slice(0, MOST)
      return { text: rows.map((n) => `「${n.title}」${n.date}\n${clip(n.body, 400)}`).join('\n\n'), brief: t('brief', { n: rows.length }) }
    },
  },
  {
    name: 'notes_write', label: 'notes.agentTools.write', icon: 'edit', guide: 'notes.agentTools.writeGuide', kind: 'write', input: ['title', 'text'], defaultPermission: 'ask',
    run: async ({ title, text }, { post }) => {
      const note = await (await repo()).save({ title: title.slice(0, 40), body: text, mood: 'starry' })
      post?.({ share: toCard(note) })
      return { text: t('done', { title: note.title }), brief: `「${note.title}」` }
    },
  },
]
