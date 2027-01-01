// 一局棋：載入、輪流下、暫停、悔棋、認輸、開新局、換成別的存檔。棋步每走一步就存，離開再回來接著下。
import { computed, onMounted, onUnmounted, ref, shallowRef, toRaw } from 'vue'
import { loadRepo } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { listCharacters, type CharacterSummary } from '@/core/identity'
import { showToast } from '@/ui'
import type { GamesRepo } from '../data/repo'
import { other, piecesAfter, replay, type BoardId, type Move } from '../logic/boards'
import { isMyTurn, undoTo } from '../logic/match'
import { decide } from '../logic/brain'
import { rest } from '../logic/think'
import type { Match, MatchSetup } from '../types'
import { useTalk } from './useTalk'

/** 電腦至少想這麼久，看得清楚它下在哪裡。 */
const PAUSE = 600
const wait = (ms: number): Promise<void> => new Promise((done) => { setTimeout(done, ms) })
const repo = (): Promise<GamesRepo> => loadRepo<GamesRepo>('games')

/** 目前這局的資料。改了先反映在畫面上，再存。 */
function useSaved(game: BoardId) {
  const { t } = useI18n()
  const match = shallowRef<Match>()
  const cards = shallowRef<CharacterSummary[]>([])
  const loading = ref(true)
  const error = ref<unknown>(null)
  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const [found, all] = await Promise.all([(await repo()).matchOf(game), listCharacters()])
      match.value = found
      cards.value = all
    } catch (err) { error.value = err } finally { loading.value = false }
  }
  async function change(edit: (m: Match) => void): Promise<void> {
    if (!match.value) return
    const next = structuredClone(toRaw(match.value))
    edit(next)
    match.value = next
    try { await (await repo()).save(next.id, edit) } catch { showToast(t('common.error'), 'error') }
  }
  return { match, cards, loading, error, load, change }
}

/** 輪流下。電腦想的時候離開、悔棋或開新局，就不等那一步。 */
function useTurns(game: BoardId, { match, change }: Pick<ReturnType<typeof useSaved>, 'match' | 'change'>, happened: (over: boolean) => void, hear: (texts: string[]) => Promise<void>) {
  const { t } = useI18n()
  const thinking = ref(false)
  const paused = ref(false)
  let turn = 0
  async function play(move: Move): Promise<void> {
    const m = match.value
    if (!m || m.end) return
    const { end } = replay(game, [...m.moves, move])
    await change((x) => {
      x.moves.push(move)
      x.at = Date.now()
      delete x.reminded
      if (end) x.end = end
    })
    happened(!!end)
    await theirs()
  }
  async function theirs(): Promise<void> {
    const m = match.value
    if (!m || m.end || paused.value || isMyTurn(m)) return
    const mine = ++turn
    thinking.value = true
    const [{ move, lines, trouble }] = await Promise.all([decide(m), wait(PAUSE)])
    if (mine !== turn) return
    thinking.value = false
    if (trouble) showToast(t(`games.board.${trouble}`), 'error')
    if (lines.length) await hear(lines)
    if (move) await play(move)
  }
  function stop(): void {
    turn += 1
    thinking.value = false
  }
  /** 暫停時對手也不想了；繼續時重新想這一步。 */
  function pause(on: boolean): void {
    paused.value = on
    if (on) stop()
    else void theirs()
  }
  return { thinking, paused, play, theirs, stop, pause }
}

export function useMatch(game: BoardId) {
  const saved = useSaved(game)
  const { match, cards, change } = saved
  const { waiting: talking, chime, say, hush, hear } = useTalk(match, change)
  const { thinking, paused, play, theirs, stop, pause } = useTurns(game, saved, (over) => void chime(over ? 'end' : 'moment'), hear)
  const moves = computed(() => match.value?.moves ?? [])
  const now = computed(() => replay(game, moves.value))
  const pieces = computed(() => piecesAfter(game, moves.value))
  const myTurn = computed(() => !!match.value && isMyTurn(match.value) && !paused.value)
  const undoable = computed(() => (match.value && !match.value.end ? undoTo(moves.value.length, match.value.mine) : undefined))
  const rival = computed(() => cards.value.find((c) => c.id === match.value?.characterId))

  async function undo(): Promise<void> {
    const n = undoable.value
    if (n === undefined) return
    stop()
    await change((m) => { m.moves.length = n; m.at = Date.now(); m.spokeAt = Math.min(m.spokeAt, n) })
  }
  async function resign(): Promise<void> {
    stop()
    await change((m) => { m.end = { winner: other(m.mine), why: 'resign' }; m.at = Date.now() })
    void chime('end')
  }
  async function begin(setup: MatchSetup): Promise<void> {
    stop()
    hush()
    paused.value = false
    match.value = await (await repo()).begin(setup)
    // 由 API 走棋又是對方先走時，第一步就會說話。
    if (setup.brain === 'local' || setup.mine === 1) void chime('start')
    await theirs()
  }
  async function pick(id: string): Promise<void> {
    stop()
    hush()
    await (await repo()).pick(id)
    match.value = await (await repo()).matchOf(game)
    pause(false)
  }
  onMounted(async () => { await saved.load(); void theirs() })
  onUnmounted(() => { stop(); rest() })
  return { match, rival, loading: saved.loading, error: saved.error, reload: saved.load, now, pieces, myTurn, thinking, paused, pause, undoable, play, undo, resign, begin, pick, talking, say }
}
