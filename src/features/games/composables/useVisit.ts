// 進來和離開這個遊戲時：從聊天的邀請進來（?with=角色）就直接和他開始；玩完離開後，他會在聊天裡接著說。
import { onUnmounted, watch, type Ref } from 'vue'
import { useRoute } from 'vue-router'
import { emit } from '@/core/events'
import { listCharacters, type CharacterSummary } from '@/core/identity'
import { wording } from '@/core/wording'
import { useKept } from '@/ui'
import { lineOf, nameOf, wonBy } from '../logic/lines'
import { userName } from '../logic/voice'
import type { Match, Round } from '../types'

type Play = Match | Round
const begun = (x: Play): boolean => ('moves' in x ? x.moves.length > 0 : x.used > 0)

/** 這次來玩完了幾局。離開時一起說，不會每一局都來找你。 */
function useAfter(now: () => Play | undefined): void {
  const done = new Map<string, Play>()
  watch(now, (x, before) => {
    if (!x?.end || before?.id !== x.id || before.end) return
    done.set(x.id, x)
    const won = wonBy(x)
    emit('games:finished', { id: x.id, game: nameOf(x.game), ...(x.characterId ? { characterId: x.characterId } : {}), ...(won === undefined ? {} : { won }) })
  })
  onUnmounted(async () => {
    const all = [...done.values()].filter((x) => x.characterId)
    const last = all.at(-1)
    if (!last) return
    const user = await userName(last.characterId)
    const list = all.filter((x) => x.characterId === last.characterId).map((x) => `- ${lineOf(x, user)}`).join('\n')
    emit('companion:cue', { characterId: last.characterId, sure: true, topic: 'games/matches', about: wording('games.ai.after', { user, list }) })
  })
}

/** begin：和這位角色直接開始。ask：讓使用者自己選（第一次玩，或和別人的還沒下完）。 */
export function useVisit({ loading, error, now, begin, ask }: { loading: Ref<boolean>; error: Ref<unknown>; now: () => Play | undefined; begin: (card: CharacterSummary) => void; ask: () => void }): void {
  const who = String(useRoute().query.with ?? '')
  // 從下一頁返回時不再開新的一局。
  const came = useKept('came', false)
  watch(loading, async (on) => {
    if (on || error.value) return
    const old = now()
    const invited = who && !came.value
    came.value = true
    if (!invited) return old ? undefined : ask()
    if (old && !old.end && old.characterId === who) return
    const card = (await listCharacters()).find((c) => c.id === who)
    if (card && (!old || old.end || !begun(old))) begin(card)
    else ask()
  })
  useAfter(now)
}
