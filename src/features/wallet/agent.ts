// Agent 模式：翻你們之間送過的紅包和禮物。發和收用聊天裡的標記就好，一句話的事不用分步驟。
import type { ToolDef } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { ALL } from './types'
import { yuan } from './logic/deals'
import { walletRepo } from './logic/flow'
import { dealLine } from './logic/words'
import { wording } from '@/core/wording'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`wallet.agentTools.${key}`, args)
const MOST = 20

export const tools: ToolDef[] = [{
  name: 'wallet_read', label: 'wallet.agentTools.read', icon: 'gift', guide: 'wallet.agentTools.readGuide', kind: 'read', input: ['word?'], about: 'gifts', defaultPermission: 'allow',
  run: async ({ word }, { characterId, userName }) => {
    if (!characterId) return t('none')
    const repo = await walletRepo()
    const [deals, cents] = await Promise.all([repo.deals(), repo.balance(characterId)])
    const rows = deals.filter((d) => !d.sample && d.to !== ALL && (d.from === characterId || d.to === characterId)).map((d) => dealLine(d, userName)).filter((x) => !word || x.includes(word)).slice(0, MOST).reverse()
    return { text: [cents === undefined ? '' : wording('wallet.links.balance', { n: yuan(cents) }), ...rows].filter(Boolean).join('\n') || t('none'), brief: rows.length ? t('found', { n: rows.length }) : t('none') }
  },
}]
