// 選城市的面板：選過的、常用的，也可以用定位。
import { ref, shallowRef, watch, type Ref } from 'vue'
import { LocateError, platform } from '@/core/platform'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import { placeHere } from '../data/openMeteo'
import type { Place } from '../types'
import { loadWeather } from './useWeather'

const COMMON = ['台北', '高雄', '香港', '上海', '北京', '广州', '新加坡', '吉隆坡']

export function useCityPick(open: Ref<boolean>, query: Ref<string>, picked: () => void) {
  const { t } = useI18n()
  const saved = shallowRef<Place[]>([])
  const common = shallowRef<Place[]>([])
  const locating = ref(false)

  watch(open, async (on) => {
    if (!on) return
    const repo = await loadWeather()
    query.value = ''
    saved.value = await repo.places()
    common.value = (await Promise.all(COMMON.map((name) => repo.nearby(name)))).map((x) => x[0])
  }, { immediate: true })

  async function choose(place: Place): Promise<void> {
    await (await loadWeather()).choose(place)
    open.value = false
    picked()
  }
  async function forget(id: string): Promise<void> {
    const repo = await loadWeather()
    const wasCurrent = saved.value[0]?.id === id
    await repo.forget(id)
    saved.value = await repo.places()
    if (wasCurrent) picked()
  }
  async function locate(): Promise<void> {
    if (locating.value) return
    locating.value = true
    try {
      const at = await platform.locate()
      // 等定位時已經關掉或選了別的，就不要再換。
      if (open.value) await choose(placeHere(at))
    } catch (err) {
      if (open.value) showToast(t(`weather.errors.${err instanceof LocateError ? err.reason : 'unavailable'}`), 'error', 4000)
    } finally {
      locating.value = false
    }
  }
  return { saved, common, locating, choose, forget, locate }
}
