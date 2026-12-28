// 搜尋城市：打字先出現內建的，停一下再補上線上找到的。
import { computed, ref, shallowRef, watch } from 'vue'
import type { Place } from '../types'
import { loadWeather } from './useWeather'

const WAIT = 350

export function useCitySearch() {
  const query = ref('')
  const found = shallowRef<Place[]>([])
  const searching = ref(false)
  const offline = ref(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  /** 只收最後一次打的字的結果。 */
  let latest = 0

  async function online(text: string, id: number): Promise<void> {
    try {
      const all = await (await loadWeather()).search(text)
      if (id === latest) found.value = all
    } catch {
      if (id === latest) offline.value = true
    } finally {
      if (id === latest) searching.value = false
    }
  }
  watch(query, async (value) => {
    clearTimeout(timer)
    const id = ++latest
    const text = value.trim()
    offline.value = false
    searching.value = !!text
    const near = text ? await (await loadWeather()).nearby(text) : []
    if (id !== latest) return
    found.value = near
    if (text) timer = setTimeout(() => void online(text, id), WAIT)
  })
  const none = computed(() => !!query.value.trim() && !searching.value && !found.value.length)
  return { query, found, searching, offline, none }
}
