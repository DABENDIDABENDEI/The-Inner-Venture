// 猜詞、你畫我猜、二十問、真心話共用：載入、存、開新的一局、請角色做事。每一步都存，離開再回來接著玩。
import { computed, onMounted, onUnmounted, ref, shallowRef, toRaw } from 'vue'
import { loadRepo } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { listCharacters, type CharacterSummary } from '@/core/identity'
import { newId } from '@/core/storage'
import { showToast } from '@/ui'
import type { GamesRepo } from '../data/repo'
import { NoEyes, sayBye } from '../logic/ask-round'
import type { Round, RoundSetup, TalkLine, WordId } from '../types'

const repo = (): Promise<GamesRepo> => loadRepo<GamesRepo>('games')

/** 在這一局加幾句話。mark：這句是題目。 */
const talk = (from: TalkLine['from'], texts: string[], mark?: TalkLine['mark']) => (r: Round): void => { r.talk.push(...texts.map((text) => ({ id: newId(), from, text, ...(mark ? { mark } : {}) }))) }

/** 目前這局的資料。改了先反映在畫面上，再存。 */
function useSaved(game: WordId) {
  const { t } = useI18n()
  const round = shallowRef<Round>()
  const cards = shallowRef<CharacterSummary[]>([])
  const loading = ref(true)
  const error = ref<unknown>(null)

  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try { [round.value, cards.value] = await Promise.all([(await repo()).roundOf(game), listCharacters()]) } catch (err) { error.value = err } finally { loading.value = false }
  }
  async function change(edit: (r: Round) => void): Promise<void> {
    if (!round.value) return
    const next = structuredClone(toRaw(round.value))
    const touch = (r: Round): void => { edit(r); r.at = Date.now() }
    touch(next)
    round.value = next
    try { await (await repo()).keep(next.id, touch) } catch { showToast(t('common.error'), 'error') }
  }
  return { round, cards, loading, error, load, change }
}

export function useRound(game: WordId) {
  const { t } = useI18n()
  const { round, cards, loading, error, load, change } = useSaved(game)
  const busy = ref(false)
  let turn = 0

  /** 請角色做一件事，做完再改這一局。中途開了新的一局或離開就不管它；失敗時說一聲，可以再按一次。 */
  async function ask<T>(work: (r: Round) => Promise<T>, done: (r: Round, result: T) => void): Promise<boolean> {
    const r = round.value
    if (!r || busy.value) return false
    const mine = ++turn
    busy.value = true
    try {
      const result = await work(toRaw(r))
      if (mine !== turn) return false
      await change((x) => done(x, result))
      return true
    } catch (err) {
      console.warn('[games] round failed', err)
      if (mine === turn) showToast(t(err instanceof NoEyes ? 'games.draw.blind' : 'games.board.noReply'), 'error')
      return false
    } finally { if (mine === turn) busy.value = false }
  }
  function stop(): void {
    turn += 1
    busy.value = false
  }
  /** 結束這一局。bye：請角色說兩句。 */
  async function finish(end: NonNullable<Round['end']>, bye: boolean): Promise<void> {
    stop()
    await change((r) => { r.end = end })
    if (!bye) return
    const r = toRaw(round.value!)
    // 沒回覆也沒關係，這一局已經結束了。
    const lines = await sayBye(r).catch((err: unknown) => { console.warn('[games] bye failed', err); return [] })
    if (round.value?.id === r.id && lines.length) await change(talk('them', lines))
  }
  async function begin(setup: RoundSetup): Promise<void> {
    stop()
    round.value = await (await repo()).open(setup)
  }
  /** 換成別的存檔。 */
  async function pick(id: string): Promise<void> {
    stop()
    await (await repo()).pick(id)
    round.value = await (await repo()).roundOf(game)
  }
  const rival = computed(() => cards.value.find((c) => c.id === round.value?.characterId))
  onMounted(load)
  onUnmounted(stop)
  return { round, rival, loading, error, reload: load, busy, change, talk, ask, finish, begin, pick }
}
export type RoundTools = ReturnType<typeof useRound>
