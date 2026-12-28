// 某一天的天氣，從天氣 App 拿。天氣關掉或拿不到時不顯示，不影響日曆。
import { onMounted, shallowRef } from 'vue'
import { isUsable, loadRepo } from '@/core/feature'
import type { IconName } from '@/ui'

interface WeatherSource {
  place(): Promise<unknown>
  dayLine(date: string): Promise<{ icon: IconName; text: string } | undefined>
}

export function useDayWeather(date: string, wanted: boolean) {
  /** unset：還沒選城市。 */
  const weather = shallowRef<{ icon: IconName; text: string } | 'unset'>()
  onMounted(async () => {
    if (!wanted || !isUsable('weather')) return
    try {
      const repo = await loadRepo<WeatherSource>('weather')
      weather.value = await repo.place() ? await repo.dayLine(date) : 'unset'
    } catch (err) { console.warn('[calendar] weather unavailable', err) }
  })
  return weather
}
