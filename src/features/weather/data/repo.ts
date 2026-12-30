import type { Forecast, Place } from '../types'

/** 天氣的資料介面。拿不到時丟出 WeatherError。 */
export interface WeatherRepo {
  /** 目前選的城市；還沒選過就沒有。 */
  place(): Promise<Place | undefined>
  /** 選過的城市，最近的在前面。 */
  places(): Promise<Place[]>
  choose(place: Place): Promise<void>
  forget(id: string): Promise<void>
  /** 內建清單裡符合的，不用連線。 */
  nearby(query: string): Promise<Place[]>
  search(query: string): Promise<Place[]>
  /** 上次存下來的，可能是舊的。先拿來顯示，不用等網路。 */
  saved(): Promise<Forecast | undefined>
  /** 目前城市的天氣。半小時內用存好的；fresh 一定重新取得。沒選城市時沒有。 */
  forecast(fresh?: boolean): Promise<Forecast | undefined>
  /** 看別的城市，不換掉目前選的。 */
  look(place: Place): Promise<Forecast>
  /** 給其他功能用：某一天（YYYY-MM-DD）的天氣寫成一行。沒選城市或沒有那天的資料時沒有。 */
  dayLine(date: string): Promise<{ icon: string; text: string } | undefined>
}
