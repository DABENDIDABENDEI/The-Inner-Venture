// 發動態的草稿：文字、照片、便箋、心情、地點、附上的東西，還有叫誰來看。
import { computed, onUnmounted, reactive, ref, shallowRef, watch, type Ref } from 'vue'
import { prepareImage } from '@/core/assets'
import type { ShareCard } from '@/core/feature'
import { companionFor, listCharacters, type CharacterSummary } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { readSetting, writeSetting } from '@/core/storage'
import { showToast } from '@/ui'
import type { Mood, Paper, PostContent } from '../types'

export const MAX_IMAGES = 9
interface Draft { text: string; images: string[]; paper?: Paper; mood?: Mood; place: string; card?: ShareCard }
export interface Invite { asks: string[]; passers: boolean }
const blank = (): Draft => ({ text: '', images: [], paper: undefined, mood: undefined, place: '', card: undefined })

function useImages(draft: Draft) {
  const { t } = useI18n()
  const held = new Map<string, () => void>()
  async function addImages(files: File[]): Promise<void> {
    for (const file of files.slice(0, MAX_IMAGES - draft.images.length)) {
      try {
        const { id, release } = await prepareImage(file)
        if (draft.images.includes(id)) continue
        held.set(id, release)
        draft.images.push(id)
      } catch { showToast(t('common.badImage'), 'error') }
    }
  }
  /** 暫存的圖不用了（已經存好，或丟掉草稿）。 */
  function letGo(): void {
    held.forEach((release) => release())
    held.clear()
  }
  onUnmounted(letGo)
  return { addImages, letGo }
}

/** 上次叫了誰就先選誰；第一次先選最近聊天的那位，路人也歡迎。 */
function useInvite(open: Ref<boolean>) {
  const cards = shallowRef<CharacterSummary[]>([])
  const asks = ref<string[]>([])
  const passers = ref(true)
  watch(open, async (on) => {
    if (!on) return
    cards.value = await listCharacters().catch(() => [])
    const saved = readSetting<string[] | undefined>('space.asks', undefined) ?? [(await companionFor('space'))?.id]
    asks.value = cards.value.map((c) => c.id).filter((id) => saved.includes(id))
    passers.value = readSetting('space.passers', true)
  })
  function ask(id: string): void {
    asks.value = asks.value.includes(id) ? asks.value.filter((x) => x !== id) : [...asks.value, id]
  }
  function remember(): Invite {
    writeSetting('space.asks', asks.value)
    writeSetting('space.passers', passers.value)
    return { asks: [...asks.value], passers: passers.value }
  }
  return { cards, asks, passers, ask, remember }
}

export function useCompose(open: Ref<boolean>) {
  const draft = reactive<Draft>(blank())
  const { addImages, letGo } = useImages(draft)
  const invite = useInvite(open)
  const ready = computed(() => !!draft.text.trim() || draft.images.length > 0 || !!draft.card)
  const dirty = computed(() => ready.value || !!draft.place.trim() || !!draft.mood || !!draft.paper)
  function clear(): void {
    letGo()
    Object.assign(draft, blank())
  }
  const content = (): PostContent => ({
    text: draft.text.trim(), photos: [], images: [...draft.images], mood: draft.mood, place: draft.place.trim() || undefined, paper: draft.paper, card: draft.card,
  })
  return { draft, addImages, ...invite, ready, dirty, clear, content }
}
export type Compose = ReturnType<typeof useCompose>
