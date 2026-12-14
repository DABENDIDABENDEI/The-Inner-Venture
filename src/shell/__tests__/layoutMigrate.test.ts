// 桌面排版第 1 版 → 第 2 版：舊的 shell:settings（當時是美化）改成美化，再補上設置。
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
  it('舊的美化改名，小遊戲有組件時用設置換掉小遊戲圖示', () => {
    const out = migrate(v1([app('store'), app('games'), app('music'), { kind: 'shell', id: 'settings' }], [{ kind: 'widget', feature: 'games', widget: 'continue' }]))
    expect(out.v).toBe(2)
    expect(keys(out.pages[1].items)).toEqual(['store', 'music', 'shell:beautify', 'shell:settings'])
  })

  it('沒有小遊戲組件時保留小遊戲圖示，設置放在最後', () => {
    const out = migrate(v1([app('games'), { kind: 'shell', id: 'settings' }]))
    expect(keys(out.pages[1].items)).toEqual(['games', 'shell:beautify', 'shell:settings'])
  })

  it('已經是第 2 版就不動', () => {
    const saved = { v: 2, ...v1([{ kind: 'shell', id: 'settings' }]) }
    expect(migrate(saved)).toBe(saved)
  })
})
