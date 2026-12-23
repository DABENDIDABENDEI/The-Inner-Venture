// 有哪幾支手機可以看、現在拿的是哪一支。從角色卡過來（?with=角色）就直接拿那一支。
import { computed, onMounted, ref, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { loadRepo } from '@/core/feature'
import { companionFor, listCharacters, rememberCompanion, type CharacterSummary } from '@/core/identity'
import type { HisPhoneRepo } from '../data/repo'
import type { LockInfo } from '../types'

export function usePhones() {
  const route = useRoute()
  const router = useRouter()
  const phones = shallowRef<CharacterSummary[]>([])
  const owner = ref<string>()
  const info = shallowRef<LockInfo>()
  const loading = ref(true)
  const error = ref<unknown>(null)
  const name = computed(() => phones.value.find((c) => c.id === owner.value)?.name ?? '')

  async function take(id: string): Promise<void> {
    const lock = await (await loadRepo<HisPhoneRepo>('his-phone')).lock(id)
    owner.value = id
    info.value = lock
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
  onMounted(load)
  return { phones, owner, name, info, loading, error, load, take }
}
