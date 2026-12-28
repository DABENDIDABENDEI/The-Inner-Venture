// 目前城市的天氣：先顯示存著的，再換成新的；拿不到新的時留著舊的並說明。
import { computed, ref, shallowRef, watch } from 'vue'
import { loadRepo, useRepoQuery } from '@/core/feature'
import type { WeatherRepo } from '../data/repo'
import { daysAhead, hoursAhead } from '../logic/time'
import { WeatherError, type Forecast, type Place } from '../types'

const FRESH_ENOUGH = 60 * 60_000
export const loadWeather = (): Promise<WeatherRepo> => loadRepo<WeatherRepo>('weather')

const reasonOf = (err: unknown): WeatherError['reason'] => (err instanceof WeatherError ? err.reason : 'data')

export function useWeather() {
  const place = shallowRef<Place>()
  /** 上次存下來的，等新的回來之前先用。 */
  const early = shallowRef<Forecast>()
  const { data, loading, error, reload } = useRepoQuery('weather', async (repo: WeatherRepo) => {
    place.value = await repo.place()
    early.value = await repo.saved()
    return repo.forecast()
  })
  const refreshing = ref(false)
  const failed = shallowRef<WeatherError['reason']>()
  watch(error, (err) => { failed.value = err ? reasonOf(err) : undefined })

  /** 換城市時不能拿上一個城市的來顯示。 */
  const forecast = computed(() => [data.value, early.value].filter((f): f is Forecast => !!f && f.id === place.value?.id).sort((a, b) => b.at - a.at).at(0))
  const days = computed(() => (forecast.value ? daysAhead(forecast.value) : []))
  const hours = computed(() => (forecast.value ? hoursAhead(forecast.value) : []))
  /** 顯示的不是最近的天氣。 */
  const stale = computed(() => !!forecast.value && !loading.value && !refreshing.value && Date.now() - forecast.value.at > FRESH_ENOUGH)
  /** 還沒選城市（讀完才知道）。 */
  const unset = computed(() => !loading.value && !error.value && !place.value)

  async function refresh(): Promise<void> {
    if (refreshing.value) return
    refreshing.value = true
    failed.value = undefined
    try {
      const next = await (await loadWeather()).forecast(true)
      if (next?.id === place.value?.id) data.value = next
      error.value = null
    } catch (err) {
      failed.value = reasonOf(err)
    } finally {
      refreshing.value = false
    }
  }
  return { place, forecast, days, hours, stale, unset, loading, refreshing, failed, reload, refresh }
}
