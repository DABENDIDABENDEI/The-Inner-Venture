// 桌面排版搬家：第 1 版的 shell:settings（當時是美化）改成美化並補上設置；第 3 版把小遊戲圖示放回主頁；第 4 版多了天氣，第 5 版多了幫助，第 6 版多了交換日記和信件，第 7 版多了錢包。
import { describe, it, expect } from 'vitest'
import { migrate } from '../layout/layoutStore'
import type { HomeItem, HomePage } from '../layout/homeLayout'

const app = (feature: string): HomeItem => ({ kind: 'app', feature })
const keys = (items: HomeItem[]) => items.map((it) => (it.kind === 'shell' ? `shell:${it.id}` : it.kind === 'app' ? it.feature : `w:${it.feature}`))

function v1(mainItems: HomeItem[], rightItems: HomeItem[] = []): { pages: HomePage[]; dock: HomeItem[] } {
  return {
    pages: [
      { id: 'left', header: 'small-clock', items: [] },
      { id: 'main', header: 'big-clock', items: mainItems },
      { id: 'right', header: 'small-clock', items: rightItems },
    ],
    dock: [],
  }
}

describe('桌面排版搬家', () => {
  it('第 1 版：舊的美化改名，設置放在最後，小遊戲留著', () => {
    const out = migrate(v1([app('store'), app('games'), app('music'), { kind: 'shell', id: 'settings' }]))
    expect(out.v).toBe(7)
    expect(keys(out.pages[1].items)).toEqual(['store', 'games', 'music', 'wallet', 'shell:beautify', 'shell:settings', 'shell:help', 'weather'])
  })

  it('第 2 版：小遊戲被拿掉了，放回應用商城後面；設置排在前面也不會被改名', () => {
    const out = migrate({ v: 2, ...v1([{ kind: 'shell', id: 'settings' }, app('store'), app('music'), { kind: 'shell', id: 'beautify' }]) })
    expect(keys(out.pages[1].items)).toEqual(['shell:settings', 'shell:help', 'store', 'games', 'music', 'wallet', 'shell:beautify', 'weather'])
  })

  it('小遊戲已經在別頁就不重複加', () => {
    const out = migrate({ v: 2, ...v1([app('store'), { kind: 'shell', id: 'settings' }], [app('games')]) })
    expect(keys(out.pages[1].items)).toEqual(['store', 'shell:settings', 'shell:help', 'weather'])
  })

  it('第 3 版：左頁沒動過就放天氣組件，動過的在主頁最後加圖示，已經有的不重複', () => {
    const month: HomeItem = { kind: 'widget', feature: 'calendar', widget: 'month' }
    const unread: HomeItem = { kind: 'widget', feature: 'sms', widget: 'unread' }
    const from = (left: HomeItem[]) => {
      const saved = { v: 3, ...v1([app('games'), { kind: 'shell', id: 'settings' }]) }
      saved.pages[0].items = left
      return migrate(saved).pages.map((p) => keys(p.items))
    }
    expect(from([month, unread]).slice(0, 2)).toEqual([['w:calendar', 'w:weather', 'w:sms'], ['games', 'shell:settings', 'shell:help']])
    expect(from([{ ...month, size: '4x2' }, unread])[0]).toEqual(['w:calendar', 'w:sms'])
    expect(from([unread, month]).slice(0, 2)).toEqual([['w:sms', 'w:calendar'], ['games', 'shell:settings', 'shell:help', 'weather']])
    expect(from([month, app('weather')]).slice(0, 2)).toEqual([['w:calendar', 'weather'], ['games', 'shell:settings', 'shell:help']])
  })

  it('第 4 版：幫助放在設置後面；桌面上沒有設置就放最後，已經有的不重複', () => {
    const from = (items: HomeItem[]) => keys(migrate({ v: 4, ...v1([...items, app('games')]) }).pages[1].items)
    expect(from([{ kind: 'shell', id: 'settings' }])).toEqual(['shell:settings', 'shell:help', 'games'])
    expect(from([{ kind: 'shell', id: 'help' }, { kind: 'shell', id: 'settings' }])).toEqual(['shell:help', 'shell:settings', 'games'])
  })

  it('第 5 版：右頁沒動過就換成新的預設，動過的在最後一頁加圖示，已經有的不重複', () => {
    const w = (feature: string, widget: string): HomeItem => ({ kind: 'widget', feature, widget })
    const from = (right: HomeItem[]) => keys(migrate({ v: 5, ...v1([app('games'), app('weather'), { kind: 'shell', id: 'help' }, { kind: 'shell', id: 'settings' }], right) }).pages[2].items)
    expect(from([w('pomodoro', 'timer'), w('music', 'now-playing'), w('games', 'continue')])).toEqual(['w:pomodoro', 'w:diary', 'w:letters', 'w:music', 'w:games', 'wallet'])
    expect(from([w('music', 'now-playing')])).toEqual(['w:music', 'diary', 'letters', 'wallet'])
    expect(from([app('diary'), w('letters', 'mailbox')])).toEqual(['diary', 'w:letters', 'wallet'])
  })

  it('第 6 版：錢包放在音樂後面，主頁沒有音樂就放最後一頁；已經有的不重複', () => {
    const w = (feature: string, widget: string): HomeItem => ({ kind: 'widget', feature, widget })
    const from = (left: HomeItem[], main: HomeItem[]) => {
      const saved = { v: 6, ...v1([...main, app('games'), { kind: 'shell', id: 'help' }, { kind: 'shell', id: 'settings' }], [app('diary'), app('letters'), app('weather')]) }
      saved.pages[0].items = left
      return migrate(saved).pages.map((p) => keys(p.items))
    }
    const LEFT = [w('calendar', 'month'), w('weather', 'now'), w('sms', 'unread')]
    expect(from(LEFT, [app('music'), app('store')]).slice(0, 2)).toEqual([['w:calendar', 'w:weather', 'w:sms'], ['music', 'wallet', 'store', 'games', 'shell:help', 'shell:settings']])
    expect(from([w('sms', 'unread')], [app('store')])).toEqual([['w:sms'], ['store', 'games', 'shell:help', 'shell:settings'], ['diary', 'letters', 'weather', 'wallet']])
    expect(from([w('wallet', 'purse')], [app('music')]).slice(0, 2)).toEqual([['w:wallet'], ['music', 'games', 'shell:help', 'shell:settings']])
  })

  it('已經是最新版就不動', () => {
    const saved = { v: 7, ...v1([{ kind: 'shell', id: 'settings' }]) }
    expect(migrate(saved)).toBe(saved)
  })
})
