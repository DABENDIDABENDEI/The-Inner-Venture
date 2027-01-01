import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CITIES } from '../data/cities'
import { fetchForecast, placeHere, readForecast, searchOnline } from '../data/openMeteo'
import { matchCities, mergePlaces, plain } from '../logic/search'
import { skyIcon, skyOf } from '../logic/sky'
import { clockOf, daysAhead, deg, hoursAhead, percent } from '../logic/time'
import type { Place, WeatherError } from '../types'
import { OFFSET, sampleForecast } from './sample'

// UTC 12/28 18:30，城市的當地時間已經是 12/29 02:30。
const NOW = Date.UTC(2026, 11, 28, 18, 30)
const place: Place = { id: 'c-台北', name: '台北', lat: 25.0418, lon: 121.5654 }
const reply = (body: unknown, status = 200) => vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }))
const reasonOf = (run: Promise<unknown>) => run.then(() => 'ok', (err: WeatherError) => err.reason)

beforeEach(() => { vi.useFakeTimers({ now: NOW, toFake: ['Date'] }) })
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

describe('讀天氣', () => {
  it('日期和小時都照那個城市的時間', () => {
    const f = readForecast('x', sampleForecast(NOW), NOW)
    expect(f.offset).toBe(OFFSET)
    expect(f.hours[0].time).toBe('2026-12-29T02:00')
    expect(f.hours).toHaveLength(24)
    expect(daysAhead(f, NOW).map((d) => d.date).slice(0, 2)).toEqual(['2026-12-29', '2026-12-30'])
    expect(daysAhead(f, NOW)).toHaveLength(10)
    expect(hoursAhead(f, NOW + 3 * 3_600_000)[0].time).toBe('2026-12-29T05:00')
  })
  it('現在的天氣和缺的值', () => {
    const f = readForecast('x', sampleForecast(NOW), NOW)
    expect(f.now).toEqual({ temp: 17.6, feels: 16.4, humidity: 72, wind: 11.2, sky: 'partly', day: true })
    expect(f.days[0].rain).toBeUndefined()
    expect(clockOf(f.days[0].sunrise!)).toBe('06:38')
    expect(readForecast('x', { ...sampleForecast(NOW), hourly: undefined }, NOW).hours).toEqual([])
  })
  it('看不懂的內容、問太多次、連不上分開說', async () => {
    expect(() => readForecast('x', {})).toThrow('data')
    vi.stubGlobal('fetch', reply({ error: true, reason: 'x' }, 400))
    expect(await reasonOf(fetchForecast(place))).toBe('data')
    vi.stubGlobal('fetch', reply({}, 429))
    expect(await reasonOf(fetchForecast(place))).toBe('limit')
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline') }))
    expect(await reasonOf(fetchForecast(place))).toBe('network')
  })
  it('只送出約一公里精度的座標', async () => {
    const ask = reply(sampleForecast(NOW))
    vi.stubGlobal('fetch', ask)
    await fetchForecast(place)
    const url = new URL(String(ask.mock.calls[0][0]))
    expect([url.searchParams.get('latitude'), url.searchParams.get('longitude')]).toEqual(['25.04', '121.57'])
    expect(placeHere({ lat: 25.04181, lon: 121.56541 })).toMatchObject({ lat: 25.04, lon: 121.57, name: '', here: true })
  })
})

describe('找城市', () => {
  const names = (q: string, tw = false) => matchCities(CITIES, q, tw ? 'zh-TW' : 'zh-CN').map((p) => p.name)
  it('簡繁、「市」和「臺」都找得到，名稱照介面語言', () => {
    expect([names('臺北市')[0], names('广州', true)[0], names('廣州')[0]]).toEqual(['台北', '廣州', '广州'])
    expect(plain('市')).toBe('市')
  })
  it('英文介面：名稱和地區是英文，打英文、中文都找得到，不分大小寫', () => {
    const en = (q: string) => matchCities(CITIES, q, 'en')[0]
    expect(en('台北')).toMatchObject({ name: 'Taipei' })
    expect(en('xi’an').name).toBe('Xi’an')
    expect(en('new york')).toMatchObject({ name: 'New York', lat: 40.71 })
    expect(matchCities(CITIES, 'japan', 'en').map((p) => p.name)).toContain('Tokyo')
    expect(CITIES.filter((c) => c.names.length !== 3 || c.names.some((n) => !n))).toEqual([])
  })
  it('可以用地區找；空的不找', () => {
    expect(names('日本')).toContain('东京')
    expect(names(' ')).toEqual([])
  })
  it('內建清單沒有重複，座標都合理', () => {
    expect(new Set(CITIES.map((c) => c.id)).size).toBe(CITIES.length)
    expect(CITIES.filter((c) => !(Math.abs(c.lat) <= 90 && Math.abs(c.lon) <= 180))).toEqual([])
  })
  it('沒有結果時對方不給 results；兩個字的中文多查一次「市」', async () => {
    const ask = reply({ generationtime_ms: 1 })
    vi.stubGlobal('fetch', ask)
    expect(await searchOnline('台北')).toEqual([])
    expect(ask.mock.calls.map((c) => new URL(String(c[0])).searchParams.get('name'))).toEqual(['台北', '台北市'])
  })
  it('線上找到的接在後面，同一個地方只留內建的', async () => {
    vi.stubGlobal('fetch', reply({ results: [
      { id: 1, name: '臺北市', latitude: 25.05, longitude: 121.53, admin1: '台北市', country: '台灣' },
      { id: 2, name: '花壇', latitude: 24.03, longitude: 120.54, admin1: '彰化縣', country: '台灣' },
    ] }))
    const all = mergePlaces(matchCities(CITIES, '台北', 'zh-TW'), await searchOnline('台北'))
    expect(all.map((p) => [p.id, p.name, p.area])).toEqual([['c-台北', '台北', '台灣'], ['g2', '花壇', '彰化縣，台灣']])
  })
})

it('線上的地名：國名照介面語言，台灣寫縣市，機場這類不列', async () => {
  vi.stubGlobal('fetch', reply({ results: [
    { id: 1, name: '礁溪', latitude: 24.8, longitude: 121.7, admin1: '臺灣省 or 台灣省', admin2: '宜蘭縣', country: '台湾', country_code: 'TW', feature_code: 'PPL' },
    { id: 2, name: '京都', latitude: 35, longitude: 135.7, admin1: '京都府', country: '日本', country_code: 'JP', feature_code: 'PPLA' },
    { id: 3, name: 'Kyoto Heliport', latitude: 35, longitude: 135.7, admin1: '京都府', country: '日本', country_code: 'JP', feature_code: 'AIRH' },
  ] }))
  expect((await searchOnline('Kyoto')).map((p) => [p.name, p.area])).toEqual([['礁溪', expect.stringMatching(/^宜蘭縣，(台灣|台湾)$/)], ['京都', '京都府，日本']])
})

it('天氣代碼換成種類和圖示；不認得的當陰天', () => {
  expect([0, 2, 45, 82, 86, 99, 12].map(skyOf)).toEqual(['clear', 'partly', 'fog', 'heavyRain', 'heavySnow', 'hail', 'overcast'])
  expect([skyIcon('clear'), skyIcon('clear', false), skyIcon('partly', false), skyIcon('rain', false)]).toEqual(['sun', 'moon', 'cloud-moon', 'rain'])
  expect([deg(-0.4), deg(-3.6), percent(0), percent(40)]).toEqual(['0°', '-4°', '', '40%'])
})
