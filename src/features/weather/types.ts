/** 天氣的種類，決定圖示和文字（語言檔的 weather.sky）。 */
export type Sky =
  | 'clear' | 'partly' | 'overcast' | 'fog' | 'drizzle' | 'freezing' | 'lightRain' | 'rain' | 'heavyRain' | 'shower'
  | 'lightSnow' | 'snow' | 'heavySnow' | 'thunder' | 'hail'

export interface Place {
  id: string
  /** 用定位取得的位置沒有名稱，顯示「目前位置」。 */
  name: string
  /** 所在的地區，用來分辨同名的城市。 */
  area?: string
  lat: number
  lon: number
  /** 從定位來的。 */
  here?: boolean
}

/** time 是當地時間「2026-12-28T14:00」；rain 是降雨機率（%）。 */
export interface HourWeather { time: string; temp: number; sky: Sky; day: boolean; rain?: number }
export interface DayWeather { date: string; sky: Sky; max: number; min: number; rain?: number; sunrise?: string; sunset?: string; uv?: number }
export interface NowWeather { temp: number; feels: number; humidity: number; wind: number; sky: Sky; day: boolean }

export interface Forecast {
  /** 是哪個地點的（Place.id）。 */
  id: string
  /** 什麼時候取得的。 */
  at: number
  /** 當地時間和 UTC 差幾秒。 */
  offset: number
  now: NowWeather
  /** 前 14 天到後 10 天，舊的在前面。hours 只留還沒過的 24 小時。 */
  hours: HourWeather[]
  days: DayWeather[]
}

/** 為什麼拿不到天氣：連不上、問太多次、回來的內容看不懂。 */
export class WeatherError extends Error {
  constructor(readonly reason: 'network' | 'limit' | 'data', cause?: unknown) { super(reason, { cause }) }
}
