// 桌面排版搬家：第 1 版的 shell:settings（當時是美化）改成美化並補上設置；第 3 版把小遊戲圖示放回主頁。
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
    expect(out.v).toBe(3)
    expect(keys(out.pages[1].items)).toEqual(['store', 'games', 'music', 'shell:beautify', 'shell:settings'])
  })

  it('第 2 版：小遊戲被拿掉了，放回應用商城後面；設置排在前面也不會被改名', () => {
    const out = migrate({ v: 2, ...v1([{ kind: 'shell', id: 'settings' }, app('store'), app('music'), { kind: 'shell', id: 'beautify' }]) })
    expect(keys(out.pages[1].items)).toEqual(['shell:settings', 'store', 'games', 'music', 'shell:beautify'])
  })

  it('小遊戲已經在別頁就不重複加', () => {
    const out = migrate({ v: 2, ...v1([app('store'), { kind: 'shell', id: 'settings' }], [app('games')]) })
    expect(keys(out.pages[1].items)).toEqual(['store', 'shell:settings'])
  })

  it('已經是最新版就不動', () => {
    const saved = { v: 3, ...v1([{ kind: 'shell', id: 'settings' }]) }
    expect(migrate(saved)).toBe(saved)
  })
})
