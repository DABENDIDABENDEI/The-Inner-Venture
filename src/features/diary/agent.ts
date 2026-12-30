// Agent 模式：翻日記、寫日記。
import { type ToolDef } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { diaryRepo } from './logic/flow'
import { writeHere } from './logic/link'
import { known, pageText } from './logic/write'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`diary.agentTools.${key}`, args)
const MOST = 5

export const tools: ToolDef[] = [
  {
    name: 'diary_read', label: 'diary.agentTools.read', icon: 'diary', guide: 'diary.agentTools.readGuide', kind: 'read', input: ['word?'], about: 'pages', defaultPermission: 'allow',
    run: async ({ word }, { characterId, userName }) => {
      const rows = characterId ? known(await (await diaryRepo()).pages(characterId)).filter((p) => !word || pageText(p, userName).includes(word)).slice(-MOST) : []
      return { text: rows.map((p) => pageText(p, userName, 600)).join('\n\n'), brief: t('readBrief', { n: rows.length }) }
    },
  },
  {
    name: 'diary_write', label: 'diary.links.writeShort', icon: 'edit', guide: 'diary.agentTools.writeGuide', kind: 'write', input: ['text'], about: 'pages', instead: 'diary', defaultPermission: 'allow',
    run: async ({ text }, ctx) => {
      const before = ctx.characterId ? (await diaryRepo().then((r) => r.pages(ctx.characterId!))).length : 0
      await writeHere(text, ctx)
      const after = ctx.characterId ? (await diaryRepo().then((r) => r.pages(ctx.characterId!))).length : 0
      return after > before ? { text: t('wrote'), brief: t('wrote') } : t('notHere')
    },
  },
]
