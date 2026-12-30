// Agent 模式：看通過的信、寫一封。
import type { ToolDef } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { mailHere } from './logic/link'
import { lettersRepo } from './logic/post'
import { past, stamp } from './logic/write'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`letters.agentTools.${key}`, args)

export const tools: ToolDef[] = [
  {
    name: 'letter_read', label: 'letters.agentTools.read', icon: 'mail', guide: 'letters.agentTools.readGuide', kind: 'read', input: ['word?'], about: 'letters', defaultPermission: 'allow',
    run: async ({ word }, { characterId, userName }) => {
      const rows = characterId ? (await (await lettersRepo()).list()).filter((x) => !word || `${x.title}${x.body}`.includes(word)) : []
      const text = characterId ? past(rows, characterId, userName, 1200) : ''
      return { text, brief: text ? t('found') : t('none') }
    },
  },
  {
    name: 'letter_write', label: 'letters.links.writeShort', icon: 'send', guide: 'letters.agentTools.writeGuide', kind: 'write', input: ['when', 'title', 'body'], about: 'letters', instead: 'letter', defaultPermission: 'allow',
    run: async ({ when, title, body }, ctx) => {
      const sent = await mailHere({ when, title, body }, ctx)
      return sent ? { text: t('done', { at: stamp(sent.arriveAt) }), brief: t('done', { at: stamp(sent.arriveAt) }) } : t('same')
    },
  },
]
