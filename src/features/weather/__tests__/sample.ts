// 照 Open-Meteo 公開的格式寫的回覆：從 14 天前到 9 天後，城市在 UTC+8。
import type { RawForecast } from '../data/openMeteo'

const DAY = 86_400_000
const HOUR = 3_600_000
export const OFFSET = 8 * 3600

export function sampleForecast(now: number): RawForecast {
  const local = now + OFFSET * 1000
  const first = Math.floor(local / DAY) * DAY - 14 * DAY
  const days = Array.from({ length: 24 }, (_, i) => new Date(first + i * DAY).toISOString().slice(0, 10))
  const hours = Array.from({ length: 24 * 24 }, (_, i) => new Date(first + i * HOUR).toISOString().slice(0, 16))
  return {
    utc_offset_seconds: OFFSET,
    current: { time: new Date(local).toISOString().slice(0, 16), interval: 900, temperature_2m: 17.6, relative_humidity_2m: 72, apparent_temperature: 16.4, is_day: 1, weather_code: 2, wind_speed_10m: 11.2 },
    hourly: {
      time: hours, temperature_2m: hours.map((_, i) => 14 + (i % 24) / 4), weather_code: hours.map(() => 61),
      is_day: hours.map((_, i) => (i % 24 > 5 && i % 24 < 18 ? 1 : 0)), precipitation_probability: hours.map((_, i) => (i % 2 ? 55 : 0)),
    },
    daily: {
      time: days, weather_code: days.map((_, i) => [0, 3, 63, 95][i % 4]), temperature_2m_max: days.map((_, i) => 18 + (i % 4)), temperature_2m_min: days.map((_, i) => 12 + (i % 3)),
      precipitation_probability_max: days.map((_, i) => (i < 14 ? null : (i * 10) % 100)), sunrise: days.map((d) => `${d}T06:38`), sunset: days.map((d) => `${d}T17:12`), uv_index_max: days.map(() => 4.35),
    },
  }
}
