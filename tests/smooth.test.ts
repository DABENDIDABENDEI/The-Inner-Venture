// 讓手機換畫面時不會閃、不會缺字的規則，原因見 docs/architecture.md。
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(`src/${path}`, 'utf8')
const style = (path: string) => read(path).split('<style')[1].replace(/\/\*[\s\S]*?\*\//g, '')

describe('換畫面要順', () => {
  it('開 App 時主畫面只能變透明，不能用會清掉內容的藏法', () => {
    const css = style('shell/screens/HomeHost.vue')
    expect(css).toMatch(/\.away\s*{[^}]*opacity:\s*0/)
    expect(css).not.toMatch(/visibility|display/)
    expect(read('shell/screens/HomeHost.vue')).toContain(':inert="!homeShown || undefined"')
  })

  it.each(['shell/components/AppIcon.vue', 'shell/components/AppDock.vue', 'shell/components/DockItem.vue'])('%s 不用即時模糊', (path) => {
    expect(style(path)).not.toContain('backdrop-filter')
  })

  it('卡片預設沒有即時模糊', () => {
    expect(style('ui/components/GlassCard.vue')).toMatch(/backdrop-filter:\s*var\(--card-blur\)/)
    expect(read('core/theme/tokens-light.css')).toMatch(/--card-blur:\s*none/)
  })
})
