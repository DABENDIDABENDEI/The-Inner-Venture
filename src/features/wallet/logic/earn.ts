// 零錢從本來就在做的事來：專注、下棋、完成計劃、寫日記。同一件事只算一次，每天有上限。
import { i18n } from '@/core/i18n'
import { showToast } from '@/ui'
import { yuan } from './deals'
import { walletRepo } from './flow'

export type Work = 'focus' | 'game' | 'plan' | 'diary'
/** 每天最多從這件事拿到多少（分）。 */
export const MOST: Record<Work, number> = { focus: 8000, game: 4000, plan: 3000, diary: 2000 }
export const RATE = { focus: 40, win: 800, played: 300, plan: 300, diary: 1000 }

const midnight = (now: number): number => new Date(now).setHours(0, 0, 0, 0)

/** key 分得出是哪一次；text 顯示在帳單上。 */
export async function earn(kind: Work, key: string, cents: number, text?: string): Promise<number> {
  const repo = await walletRepo()
  const since = midnight(Date.now())
  const today = (await repo.bills('me')).filter((b) => b.kind === kind && b.at >= since).reduce((n, b) => n + b.cents, 0)
  const got = Math.min(Math.round(cents), MOST[kind] - today)
  if (got <= 0 || !await repo.log({ id: `${kind}-${key}`, who: 'me', kind, cents: got, ...(text ? { text } : {}) })) return 0
  showToast(i18n.global.t(`wallet.earned.${kind}`, { n: yuan(got) }))
  return got
}
