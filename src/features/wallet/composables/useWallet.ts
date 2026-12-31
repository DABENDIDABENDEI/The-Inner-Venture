// 錢包的資料和人名。東西變了自己重讀。
import { computed, onUnmounted, ref, watch } from 'vue'
import { on } from '@/core/events'
import { useRepoQuery } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { callMe, listCharacters, meFor, type CharacterSummary } from '@/core/identity'
import { loadRound } from '@/core/paper'
import type { WalletRepo } from '../data/repo'
import { ALL, type Bill, type Deal } from '../types'

interface People { cards: CharacterSummary[]; me: Face }
export interface Face { name: string; seed: number; avatarId?: string }
async function readPeople(): Promise<People> {
  const [cards, me] = await Promise.all([listCharacters(), meFor({})])
  return { cards, me: { name: callMe(me), seed: me?.seed ?? 0, avatarId: me?.avatarId } }
}
function usePeople(get: () => People | undefined) {
  const { t } = useI18n()
  const faceOf = (id: string): Face => {
    if (id === ALL) return { name: t('wallet.everyone'), seed: 0 }
    if (id === 'me') return get()?.me ?? { name: '', seed: 0 }
    return get()?.cards.find((c) => c.id === id) ?? { name: t('wallet.gone'), seed: 0 }
  }
  return { faceOf, nameOf: (id: string): string => faceOf(id).name }
}

export function useWallet() {
  loadRound()
  const query = useRepoQuery('wallet', async (r: WalletRepo) => {
    const [deals, bills, cents, people] = await Promise.all([r.deals(), r.bills('me'), r.balance('me'), readPeople()])
    return { deals, bills, cents: cents ?? 0, people }
  })
  onUnmounted(on('wallet:changed', () => { void query.refresh() }))
  return {
    ...query, ...usePeople(() => query.data.value?.people), cents: computed(() => query.data.value?.cents ?? 0),
    deals: computed<Deal[]>(() => query.data.value?.deals ?? []), bills: computed<Bill[]>(() => query.data.value?.bills ?? []),
  }
}

/** 某一筆往來。now 會在群紅包陸續被領的時候一直更新。 */
export function useDeal(id: () => string) {
  loadRound()
  const query = useRepoQuery('wallet', async (r: WalletRepo) => ({ deal: id() ? await r.deal(id()) : undefined, people: await readPeople() }))
  onUnmounted(on('wallet:changed', () => { void query.refresh() }))
  watch(id, () => { void query.refresh() })
  const deal = computed(() => query.data.value?.deal)
  const now = ref(Date.now())
  let timer = 0
  watch([deal, now], () => {
    clearTimeout(timer)
    const next = Math.min(...(deal.value?.takes ?? []).map((x) => x.at).filter((at) => at > now.value))
    if (Number.isFinite(next)) timer = window.setTimeout(() => { now.value = Date.now() }, Math.max(60, next - Date.now() + 30))
  }, { immediate: true })
  onUnmounted(() => clearTimeout(timer))
  return { ...query, deal, now, ...usePeople(() => query.data.value?.people) }
}
