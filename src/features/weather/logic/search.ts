// 搜尋城市：先比對內建的，再把線上找到的接在後面，同一個地方只留一個。
import { LOCALES, type Locale } from '@/core/i18n'
import type { City } from '../data/cities'
import type { Place } from '../types'

/** 「臺北市」「台北」當作一樣；只有「市」一個字這種不去掉。 */
export const plain = (s: string): string => s.trim().toLowerCase().replace(/臺/g, '台').replace(/(?<=..)[市县縣]$/, '')

export const toPlace = (c: City, locale: Locale): Place => {
  const i = LOCALES.indexOf(locale)
  return { id: c.id, name: c.names[i], area: c.area[i] || undefined, lat: c.lat, lon: c.lon }
}

/** 開頭一樣的排前面；也可以用地區找（「日本」）。 */
export function matchCities(cities: City[], query: string, locale: Locale): Place[] {
  const q = plain(query)
  if (!q) return []
  const rank = (c: City): number => {
    const names = c.names.map(plain)
    if (names.some((n) => n === q)) return 0
    if (names.some((n) => n.startsWith(q))) return 1
    if (names.some((n) => n.includes(q))) return 2
    return c.area.some((a) => plain(a).startsWith(q)) ? 3 : -1
  }
  return cities.map((c) => ({ c, r: rank(c) })).filter((x) => x.r >= 0).sort((a, b) => a.r - b.r).map((x) => toPlace(x.c, locale))
}

const NEAR = 0.15
const same = (a: Place, b: Place): boolean => Math.abs(a.lat - b.lat) < NEAR && Math.abs(a.lon - b.lon) < NEAR && plain(a.name).slice(0, 2) === plain(b.name).slice(0, 2)
export const mergePlaces = (local: Place[], online: Place[]): Place[] => [...local, ...online.filter((o) => !local.some((l) => same(l, o)))]
