// 聊天時角色知道你那邊的天氣，也能幫你換城市。只給天氣和你選的城市名，定位取得的位置不會說出在哪裡。
import { loadRepo, type ChatExtension } from '@/core/feature'
import { i18n } from '@/core/i18n'
import type { WeatherRepo } from './data/repo'
import { plain } from './logic/search'
import { daysAhead } from './logic/time'
import type { DayWeather, Place } from './types'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`weather.${key}`, args)
/** 網路慢時不讓聊天等，改用上次存的。 */
const PATIENCE = 2500
const later = (ms: number): Promise<undefined> => new Promise((done) => { setTimeout(done, ms) })
/** 超過這麼久的就不說了，免得講錯。 */
const TRUSTED = 3 * 3_600_000
/** 降雨機率到這麼高才特別說。 */
const LIKELY = 40

const dayText = (d: DayWeather): string =>
  t('dayLine', { sky: t(`sky.${d.sky}`), min: Math.round(d.min), max: Math.round(d.max) }) + ((d.rain ?? 0) >= LIKELY ? t('links.rain', { n: d.rain }) : '')

const sameCity = (a: Place | undefined, name: string): boolean => !!a && !a.here && plain(a.name) === plain(name)
/** 換成他寫的城市。先看內建的，沒有才上網找；已經是那個城市，或找不到，就不動。 */
async function moveTo(text: string): Promise<string | false> {
  const name = text.split('\n')[0].replace(/[\s。，「」]/g, '').slice(0, 20)
  const repo = await loadRepo<WeatherRepo>('weather')
  const now = await repo.place()
  if (!name || sameCity(now, name)) return false
  const near = await repo.nearby(name)
  const place = near.find((p) => sameCity(p, name)) ?? (near.length ? undefined : (await repo.search(name)).at(0))
  if (!place || place.id === now?.id) return false
  await repo.choose(place)
  return place.name
}

export const chat: ChatExtension = {
  knows: [{
    id: 'now', label: 'weather.links.now', short: 'weather.links.nowShort', icon: 'cloud-sun', defaultOn: true,
    build: async () => {
      const repo = await loadRepo<WeatherRepo>('weather')
      const place = await repo.place()
      if (!place) return ''
      const f = (await Promise.race([repo.forecast().catch(() => undefined), later(PATIENCE)])) ?? await repo.saved()
      if (!f || Date.now() - f.at > TRUSTED) return ''
      const [today, tomorrow] = daysAhead(f)
      return t(place.here ? 'links.here' : 'links.at', { place: place.name, now: `${t(`sky.${f.now.sky}`)} ${Math.round(f.now.temp)}°` })
        + (today ? t('links.today', { day: dayText(today) }) : '') + (tomorrow ? t('links.tomorrow', { day: dayText(tomorrow) }) : '')
    },
  }],
  actions: [{
    tag: 'city', label: 'weather.links.city', short: 'weather.links.cityShort', icon: 'map-pin', guide: 'weather.links.cityGuide', defaultOn: true, anywhere: true, about: 'now',
    state: async () => {
      const place = await (await loadRepo<WeatherRepo>('weather')).place()
      if (!place) return t('links.noCity')
      return place.here ? t('links.cityHere') : t('links.cityNow', { place: place.name })
    },
    run: moveTo,
  }],
}
