// 真的天氣。選過的城市存在設定；天氣存一份在資料庫，沒網路時還看得到（不進備份）。
import { currentLocale, i18n } from '@/core/i18n'
import { collection, readSetting, writeSetting } from '@/core/storage'
import type { Forecast, Place } from '../types'
import { matchCities, mergePlaces, toPlace } from '../logic/search'
import { skyIcon } from '../logic/sky'
import { CITIES } from './cities'
import { fetchForecast, searchOnline } from './openMeteo'
import type { WeatherRepo } from './repo'

const FRESH = 30 * 60_000
/** 連不上時，這麼久以內的還拿來用。 */
const USABLE = 12 * 3_600_000
const KEEP = 8
const KEY = 'weather.places'

const cache = collection<Forecast>('weather_cache', [], () => undefined)
/** 內建城市的名稱跟著介面語言。 */
const places = (): Place[] => readSetting<Place[]>(KEY, []).map((p) => {
  const city = CITIES.find((c) => c.id === p.id)
  return city ? toPlace(city, currentLocale()) : p
})

/** 桌面、日曆、聊天可能同時要，同一個城市只問一次。 */
const asking = new Map<string, Promise<Forecast>>()
function fetchOnce(place: Place): Promise<Forecast> {
  const running = asking.get(place.id)
  if (running) return running
  const next = fetchForecast(place).then(async (f) => {
    const kept = places().map((p) => p.id)
    await cache.update((rows) => { rows.splice(0, rows.length, f, ...rows.filter((r) => r.id !== f.id && kept.includes(r.id))) })
      .catch((err) => console.warn('[weather] cache failed', err))
    return f
  }).finally(() => asking.delete(place.id))
  asking.set(place.id, next)
  return next
}

const repo: WeatherRepo = {
  async place() { return places()[0] },
  async places() { return places() },
  async choose(place) {
    // 定位的位置只留最新一個。
    const rest = places().filter((p) => p.id !== place.id && !(p.here && place.here))
    writeSetting(KEY, [place, ...rest].slice(0, KEEP))
  },
  async forget(id) { writeSetting(KEY, places().filter((p) => p.id !== id)) },
  async nearby(query) { return matchCities(CITIES, query, currentLocale()) },
  async search(query) { return mergePlaces(matchCities(CITIES, query, currentLocale()), await searchOnline(query.trim())) },
  async saved() {
    const place = places()[0]
    return place && (await cache.list()).find((f) => f.id === place.id)
  },
  async forecast(fresh = false) {
    const place = places()[0]
    if (!place) return undefined
    const old = fresh ? undefined : await repo.saved()
    if (old && Date.now() - old.at < FRESH) return old
    try {
      return await fetchOnce(place)
    } catch (err) {
      if (old && Date.now() - old.at < USABLE) return old
      throw err
    }
  },
  look: fetchOnce,
  async dayLine(date) {
    const day = (await repo.forecast())?.days.find((d) => d.date === date)
    if (!day) return undefined
    const { t } = i18n.global
    return { icon: skyIcon(day.sky), text: t('weather.dayLine', { sky: t(`weather.sky.${day.sky}`), min: Math.round(day.min), max: Math.round(day.max) }) }
  },
}

export default repo
