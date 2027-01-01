// 手上這支手機：主人是誰、鎖屏和內容。記著上次讀到的，換頁時不會先閃一下。
import { onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { listCharacters, type CharacterSummary } from '@/core/identity'
import { busy, phoneRepo } from '../logic/refresh'
import type { LockInfo, PhoneContents } from '../types'

export interface Held { owner: CharacterSummary; info: LockInfo; phone: PhoneContents; since?: number }
const kept = new Map<string, Held>()
/** 上次讀到的，還沒讀過就沒有。 */
export const heldPhone = (id: string): Held | undefined => kept.get(id)
export const lookOf = (id: string): PhoneContents['look'] => kept.get(id)?.phone.look

export async function readPhone(owner: CharacterSummary): Promise<Held> {
  const repo = await phoneRepo()
  const [info, phone, since] = await Promise.all([repo.lock(owner.id), repo.contents(owner.id), repo.since(owner.id)])
  const held = { owner, info, phone, since }
  kept.set(owner.id, held)
  return held
}

export function usePhone(id: string) {
  const held = shallowRef<Held | undefined>(kept.get(id))
  const loading = ref(!held.value)
  const error = ref<unknown>(null)
  let alive = true
  async function load(): Promise<void> {
    error.value = null
    try {
      const owner = (await listCharacters()).find((c) => c.id === id)
      const next = owner && await readPhone(owner)
      if (alive) held.value = next
    } catch (err) { error.value = err } finally { loading.value = false }
  }
  // 更新完就重讀。
  watch(() => busy[id], (now, before) => { if (before && !now) void load() })
  onMounted(load)
  onUnmounted(() => { alive = false })
  return { held, loading, error, load }
}
