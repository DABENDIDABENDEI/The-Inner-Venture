import { beforeEach, describe, expect, it } from 'vitest'
import { applyTheme, snapshotNow } from '../customize/themes'
import { deskPack, itemStyles, packAt, photoAt, picks, wallpaper } from '../customize/store'
import { useItemLook } from '../composables/useItemLook'
import { iconFrom, hasIcons, known, myPacks, packCss, paperOf, type MyPack } from '../packs/mine'
import { artUrl, isPack, readPicks } from '../packs/packs'
import { PALETTE_KEYS, PRESETS, PRESET_IDS, contrast, darkOf, isDark, paletteVars, weakSpots } from '../packs/palette'
import fs from 'node:fs'

const ID = `my-${'a1'.repeat(16)}` as const
const pack = (part: Partial<MyPack> = {}): MyPack => ({ id: ID, name: '海邊', light: { ...PRESETS.blue }, icons: {}, photo: {}, veil: 60, ...part })
beforeEach(() => {
  myPacks.value = [pack()]
  Object.assign(picks, { home: 'plain', chat: 'plain', apps: 'plain', icons: false })
  Object.assign(wallpaper, { day: '', night: '', chat: false, apps: true })
  for (const k of Object.keys(itemStyles)) delete itemStyles[k]
})

describe('配色', () => {
  it('每一組起始配色，淺色和自動配的深色，字都看得清楚', () => {
    for (const id of PRESET_IDS) {
      const dark = darkOf(PRESETS[id])
      expect([id, isDark(PRESETS[id].paper), isDark(dark.paper)]).toEqual([id, false, true])
      for (const p of [PRESETS[id], dark]) {
        const v = paletteVars(p)
        expect([id, weakSpots(p)]).toEqual([id, []])
        for (const [text, bg] of [['--bubble-user-text', '--bubble-user-bg'], ['--pill-text', '--pill-bg'], ['--badge-text', '--badge-bg'], ['--text-soft', '--row-bg'], ['--text-soft', '--pack-paper']]) {
          expect([id, text, bg, contrast(v[text], v[bg]) >= 4]).toEqual([id, text, bg, true])
        }
      }
    }
  })
  it('純色在深色模式換掉的顏色，自製的都有給，不會留下純色的', () => {
    const css = fs.readFileSync('src/shell/packs/plain.css', 'utf8')
    const names = [...css.slice(css.indexOf("[data-theme='dark']")).matchAll(/^ +(--[\w-]+):/gm)].map((m) => m[1])
    expect(names.length).toBeGreaterThan(40)
    for (const p of [PRESETS.pink, darkOf(PRESETS.pink)]) expect(names.filter((n) => !(n in paletteVars(p)))).toEqual([])
  })
  it('文字和底色太接近時指得出是哪一個', () => {
    expect(weakSpots({ ...PRESETS.white, card: '#333333' })).toEqual(['card'])
    expect(weakSpots({ ...PRESETS.white, accent: '#FFEEEE' })).toEqual(['accent'])
  })
})

describe('自製的美化包', () => {
  it('編號格式不對的不收，不會寫進樣式', () => {
    expect(isPack(ID)).toBe(true)
    for (const bad of ['my-', 'my-1', `${ID}'] *{}`, 'mine']) expect(isPack(bad)).toBe(false)
    expect(readPicks({ home: ID, chat: "my-'x", apps: 'cookie' })).toMatchObject({ home: ID, chat: 'plain', apps: 'cookie' })
  })
  it('樣式分淺色和深色；深色沒有自己選就照淺色配', () => {
    const css = packCss(pack())
    expect(css).toContain(`--pack-paper: ${PRESETS.blue.paper};`)
    expect(css).toContain(`[data-theme='dark'] [data-look='${ID}']`)
    expect(css).toContain(`--pack-paper: ${darkOf(PRESETS.blue).paper};`)
    expect(packCss(pack({ dark: { ...PRESETS.blue, paper: '#010203' } }))).toContain('--pack-paper: #010203;')
    expect(paperOf(ID).day).toBe(PRESETS.blue.paper)
  })
  it('可以和內建的混著用；刪掉或沒有的當成純色', () => {
    Object.assign(picks, { home: ID, chat: 'glass' })
    expect([deskPack.value, packAt('chat'), packAt('apps')]).toEqual([ID, 'glass', 'plain'])
    myPacks.value = []
    expect([deskPack.value, known(ID)]).toEqual(['plain', 'plain'])
  })
  it('圖示用自製的，單獨換過的優先；沒換圖示就沒有「只換圖示」', () => {
    const look = useItemLook(() => 'app:chat')
    picks.home = ID
    expect([look.value.art, hasIcons(ID)]).toEqual(['', false])
    myPacks.value = [pack({ icons: { chat: 'plush/chat', settings: 'line/heart' } })]
    expect([look.value.art, hasIcons(ID)]).toEqual([artUrl('plush/chat'), true])
    expect(useItemLook(() => 'shell:settings').value.line).toBe('heart')
    itemStyles['app:chat'] = { art: 'animals/fox' }
    expect(look.value.art).toBe(artUrl('animals/fox'))
    itemStyles['app:chat'] = { art: 'cookie/removed' }
    expect(look.value.art).toBe(artUrl('plush/chat'))
    expect(iconFrom('img/none')).toEqual({ art: '', line: '', img: '' })
  })
  it('沒有自帶照片時用「桌布」選的', () => {
    Object.assign(wallpaper, { day: 'day.jpg', night: 'night.jpg' })
    picks.home = ID
    expect(photoAt('home')).toMatch(/^(day|night)\.jpg$/)
  })
  it('存成主題後刪掉美化包，再套用會變成純色', () => {
    Object.assign(picks, { home: ID, chat: ID })
    const saved = snapshotNow('a')
    applyTheme(saved)
    expect(picks.home).toBe(ID)
    myPacks.value = []
    applyTheme(saved)
    expect([picks.home, picks.chat]).toEqual(['plain', 'plain'])
  })
  it('七個顏色都有起始值', () => {
    for (const id of PRESET_IDS) expect(Object.keys(PRESETS[id])).toEqual([...PALETTE_KEYS])
  })
})
