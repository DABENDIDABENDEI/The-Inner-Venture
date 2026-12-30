// 有哪幾支手機可以看、現在拿的是哪一支、它的鎖屏和內容更新到什麼時候。從角色卡過來（?with=角色）就直接拿那一支。
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { companionFor, listCharacters, rememberCompanion, type CharacterSummary } from '@/core/identity'
import { busy, phoneRepo } from '../logic/refresh'
import type { LockInfo, PhoneContents } from '../types'

export function usePhones() {
  const route = useRoute()
  const router = useRouter()
  const phones = shallowRef<CharacterSummary[]>([])
  const owner = ref<string>()
  const info = shallowRef<LockInfo>()
  const phone = shallowRef<PhoneContents>()
  const loading = ref(true)
  const error = ref<unknown>(null)
  const name = computed(() => phones.value.find((c) => c.id === owner.value)?.name ?? '')

  async function read(id: string): Promise<void> {
    const repo = await phoneRepo()
    const [lock, contents] = await Promise.all([repo.lock(id), repo.contents(id)])
    info.value = lock
    phone.value = contents
  }
  async function take(id: string): Promise<void> {
    await read(id)
    owner.value = id
    rememberCompanion('his-phone', id)
    // 之後從裡面返回，看到的是最後拿的這一支。
    if (route.query.with && route.query.with !== id) await router.replace({ query: { ...route.query, with: id } })
  }
  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      phones.value = await listCharacters()
      const asked = phones.value.find((c) => c.id === route.query.with)
      const first = asked ?? await companionFor('his-phone')
      if (first) await take(first.id)
    } catch (err) { error.value = err } finally { loading.value = false }
  }
  /** 改了什麼之後重讀手上這支。 */
  const reread = async (): Promise<void> => { if (owner.value) await read(owner.value) }
  watch(() => busy[owner.value ?? ''], (now, before) => { if (before && !now) void reread() })
  onMounted(load)
  return { phones, owner, name, info, phone, loading, error, load, take, reread }
}
