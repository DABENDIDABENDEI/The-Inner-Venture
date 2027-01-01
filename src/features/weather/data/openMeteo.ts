// 天氣資料來自 Open-Meteo（https://open-meteo.com）：免費、不用密鑰，條件是非商業使用並標示出處。
// 只送出座標（取到小數兩位，約一公里）和搜尋的地名。
import { currentLocale, joined } from '@/core/i18n'
import { newId } from '@/core/storage'
import { WeatherError, type Forecast, type Place } from '../types'
import { skyOf } from '../logic/sky'
import { hoursAhead } from '../logic/time'

const FORECAST = 'https://api.open-meteo.com/v1/forecast'
const SEARCH = 'https://geocoding-api.open-meteo.com/v1/search'
const TIMEOUT = 12_000
const HOURS = 24

type Column = (number | string | null)[] | undefined
type Table = Record<string, Column>
export interface RawForecast { utc_offset_seconds?: number; current?: Record<string, number | string>; hourly?: Table; daily?: Table }
export interface RawPlace { id: number; name: string; latitude: number; longitude: number; admin1?: string; admin2?: string; country?: string; country_code?: string; feature_code?: string }

async function ask<T>(url: string, query: Record<string, string>): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${url}?${new URLSearchParams(query)}`, { signal: AbortSignal.timeout(TIMEOUT) })
  } catch (err) { throw new WeatherError('network', err) }
  if (res.status === 429) throw new WeatherError('limit')
  if (!res.ok) throw new WeatherError(res.status >= 500 ? 'network' : 'data')
  try { return await res.json() as T } catch (err) { throw new WeatherError('data', err) }
}

/** 缺的值是 null 或整欄沒有，都當作不知道。 */
const num = (col: Column, i: number): number | undefined => (typeof col?.[i] === 'number' ? col[i] : undefined)
const text = (col: Column, i: number): string | undefined => (typeof col?.[i] === 'string' ? col[i] : undefined)

export function readForecast(id: string, raw: RawForecast, at = Date.now()): Forecast {
  const { current: c, hourly = {}, daily = {} } = raw
  if (typeof c?.temperature_2m !== 'number' || !daily.time?.length) throw new WeatherError('data')
  const offset = raw.utc_offset_seconds ?? 0
  const days = daily.time.flatMap((date, i) => {
    const [code, max, min] = [num(daily.weather_code, i), num(daily.temperature_2m_max, i), num(daily.temperature_2m_min, i)]
    if (code === undefined || max === undefined || min === undefined) return []
    return [{
      date: String(date), sky: skyOf(code), max, min, rain: num(daily.precipitation_probability_max, i),
      sunrise: text(daily.sunrise, i), sunset: text(daily.sunset, i), uv: num(daily.uv_index_max, i),
    }]
  })
  const hours = (hourly.time ?? []).flatMap((time, i) => {
    const [code, temp] = [num(hourly.weather_code, i), num(hourly.temperature_2m, i)]
    return code === undefined || temp === undefined ? [] : [{ time: String(time), temp, sky: skyOf(code), day: num(hourly.is_day, i) !== 0, rain: num(hourly.precipitation_probability, i) }]
  })
  const temp = c.temperature_2m
  return {
    id, at, offset, days, hours: hoursAhead({ hours, offset }, at).slice(0, HOURS),
    now: {
      temp, feels: Number(c.apparent_temperature ?? temp), humidity: Number(c.relative_humidity_2m ?? 0), wind: Number(c.wind_speed_10m ?? 0),
      sky: skyOf(Number(c.weather_code ?? 3)), day: c.is_day !== 0,
    },
  }
}

export async function fetchForecast(place: Place): Promise<Forecast> {
  return readForecast(place.id, await ask<RawForecast>(FORECAST, {
    latitude: place.lat.toFixed(2), longitude: place.lon.toFixed(2),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m',
    hourly: 'temperature_2m,precipitation_probability,weather_code,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max',
    timezone: 'auto', past_days: '14', forecast_days: '10',
  }))
}

/** 對方的國名只有簡體，有的地區名是「A or B」，所以國名用瀏覽器的，地區名取後面那個。台灣的第一層是省，用縣市才分得出來。 */
function areaOf({ name, admin1, admin2, country, country_code: code }: RawPlace): string | undefined {
  const region = (code === 'TW' ? admin2 : undefined) ?? admin1
  const nation = code ? new Intl.DisplayNames([currentLocale()], { type: 'region' }).of(code) : country
  return joined([...new Set([region?.split(' or ').at(-1), nation])].filter((x) => x !== name), 'comma') || undefined
}
/** 機場、宮殿這些不是住的地方，不列出來。 */
const isTown = ({ feature_code: kind = 'PPL' }: RawPlace): boolean => /^(PPL|ADM|ISL)/.test(kind)

/** 對方的規則：一個字查不到，兩個字要完全一樣，三個字以上才從開頭比對。所以兩個字的中文多查一次「市」。 */
export async function searchOnline(name: string): Promise<Place[]> {
  const names = /^[\u4e00-\u9fff]{2}$/.test(name) ? [name, `${name}市`] : [name]
  const found = await Promise.all(names.map((q) => ask<{ results?: RawPlace[] }>(SEARCH, { name: q, count: '10', language: currentLocale() === 'en' ? 'en' : 'zh', format: 'json' })))
  const seen = new Set<number>()
  return found.flatMap((x) => x.results ?? []).filter((r) => isTown(r) && !seen.has(r.id) && !!seen.add(r.id)).map((r) => ({
    id: `g${r.id}`, name: r.name, lat: r.latitude, lon: r.longitude, area: areaOf(r) }))
}

/** 定位來的位置；座標先取到約一公里，存下來的也是。 */
export const placeHere = ({ lat, lon }: { lat: number; lon: number }): Place => ({
  id: `h${newId()}`, name: '', lat: Number(lat.toFixed(2)), lon: Number(lon.toFixed(2)), here: true,
})
