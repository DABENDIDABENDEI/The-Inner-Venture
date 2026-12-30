// Agent 模式的空間工具：看你和他最近發了什麼、誰留了言。
import { loadRepo, type ToolDef } from '@/core/feature'
import { formatDateTime, i18n } from '@/core/i18n'
import type { SpaceRepo } from './data/repo'
import { clip, commentText, describe } from './logic/describe'
import { asOf } from './logic/flow'
import { isMine } from './logic/news'

const MOST = 6
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`space.agentTools.${key}`, args)

export const tools: ToolDef[] = [{
  name: 'space_look', label: 'space.agentTools.look', icon: 'star', guide: 'space.agentTools.lookGuide', kind: 'read', input: ['word?'], about: 'recent', defaultPermission: 'allow',
  run: async ({ word = '' }, { personaId, characterId }) => {
    // 別的身分發的、別的角色發的都不給。範例動態沒有時間，也不算。
    const rows = asOf(await (await loadRepo<SpaceRepo>('space')).feed(), Date.now())
      .filter((p) => p.at && (p.author === 'me' ? isMine(p, personaId ?? p.personaId ?? '') : p.author === 'him' && p.characterId === characterId) && describe(p).includes(word)).slice(0, MOST)
    return { text: rows.map((p) => `${formatDateTime(new Date(p.at!))} ${p.who.name}：${clip(describe(p), 300)}\n${commentText(p, 5)}`).join('\n\n'), brief: t('brief', { n: rows.length }) }
  },
}]
