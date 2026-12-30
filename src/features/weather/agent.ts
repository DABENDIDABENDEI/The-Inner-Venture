// Agent 模式的天氣工具：你選的城市，或角色問的任何一個城市，最多看十天。
import { loadRepo, type ToolDef } from '@/core/feature'
import { currentLocale, i18n } from '@/core/i18n'
import type { WeatherRepo } from './data/repo'
import { clockOf, daysAhead, deg } from './logic/time'
import type { DayWeather, Forecast, Place } from './types'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`weather.${key}`, args)
const weekday = (date: string): string => new Intl.DateTimeFormat(currentLocale(), { weekday: 'short', timeZone: 'UTC' }).format(new Date(date))

const dayText = (d: DayWeather): string => [
  `${d.date}（${weekday(d.date)}）：${t('dayLine', { sky: t(`sky.${d.sky}`), min: Math.round(d.min), max: Math.round(d.max) })}`,
  d.rain ? t('agentTools.rain', { n: d.rain }) : '', d.sunset ? t('agentTools.sunset', { time: clockOf(d.sunset) }) : '',
].filter(Boolean).join('，')

async function find(city?: string): Promise<{ place: Place; forecast?: Forecast } | undefined> {
  const repo = await loadRepo<WeatherRepo>('weather')
  const place = city ? (await repo.search(city)).at(0) : await repo.place()
  return place && { place, forecast: city ? await repo.look(place) : await repo.forecast() }
}

export const tools: ToolDef[] = [{
  name: 'weather_look', label: 'weather.agentTools.look', icon: 'cloud-sun', guide: 'weather.agentTools.lookGuide', kind: 'read', input: ['city?', 'days?'], about: 'now', defaultPermission: 'allow',
  run: async ({ city, days }) => {
    const found = await find(city)
    if (!found?.forecast) return city ? t('agentTools.noCity', { city }) : t('links.noCity')
    const { place, forecast: f } = found
    const name = place.here ? t('agentTools.here') : place.name
    const now = `${t(`sky.${f.now.sky}`)} ${deg(f.now.temp)}`
    const rows = daysAhead(f).slice(0, Math.min(10, Math.max(1, Math.round(Number(days)) || 4)))
    return { text: [t('agentTools.now', { place: name, now }), ...rows.map(dayText)].join('\n'), brief: `${name} ${now}` }
  },
}]
