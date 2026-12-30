// 一起聽：和一位角色一起聽的這段時間。只有歌真的在播才計時，離開播放頁也會繼續，直到按「結束」。
import { computed, ref } from 'vue'
import { emit } from '@/core/events'
import { loadRepo } from '@/core/feature'
import { callMe, meFor } from '@/core/identity'
import { wording } from '@/core/wording'
import type { MusicRepo } from '../data/repo'
import { playing, track } from './state'

/** 每累積這麼多秒存一次。 */
const SAVE_EVERY = 20
/** 一起聽了這麼多分鐘，結束後他才會在聊天裡提起。 */
const WORTH = 5
const partner = ref('')
const seconds = ref(0)
let unsaved = 0
let since = 0
let last = 0
let timer: ReturnType<typeof setInterval> | undefined

async function save(): Promise<void> {
  const [id, n] = [partner.value, unsaved]
  if (!id || !n) return
  unsaved = 0
  await (await loadRepo<MusicRepo>('music')).addTogether(id, n, track.value).catch((err: unknown) => { console.warn('[music] together not saved', err) })
}
/** 手機在背景時計時器會變慢，所以看實際過了多久；停超過一分鐘的不算。 */
function tick(): void {
  const now = Date.now()
  const passed = Math.round((now - last) / 1000)
  if (passed < 1) return
  last = now
  if (!playing.value || passed > 60) return
  seconds.value += passed
  unsaved += passed
  if (unsaved >= SAVE_EVERY) void save()
}

export const session = {
  partner: computed(() => partner.value), seconds: computed(() => seconds.value),
  /** 這一次一起聽是什麼時候開始的。 */
  since: (): string => String(since),
  async start(characterId: string): Promise<void> {
    if (partner.value === characterId) return
    await session.stop()
    partner.value = characterId
    seconds.value = 0
    since = Date.now()
    last = since
    timer = setInterval(tick, 1000)
  },
  async stop(): Promise<void> {
    clearInterval(timer)
    await save()
    const [id, minutes, song] = [partner.value, Math.floor(seconds.value / 60), track.value]
    partner.value = ''
    if (!id || !song || minutes < WORTH) return
    const user = callMe(await meFor({ characterId: id }))
    emit('companion:cue', { characterId: id, topic: 'music/listening', about: wording('music.after', { user, minutes, song: `《${song.title}》 ${song.artist}` }) })
  },
}
