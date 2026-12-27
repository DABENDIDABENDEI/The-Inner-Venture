import fs from 'node:fs'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { installFeatures } from '@/core/feature'
import { FEATURES } from '@/features/registry'
import { appPack, applyToAll, deskPack, firstPack, globalStyle, homePack, itemStyles, packScope, resetItem, setItemStyle } from '../customize/store'
import { useItemLook } from '../composables/useItemLook'
import { decodeTheme, encodeTheme } from '../customize/themeCode'
import { snapshotNow } from '../customize/themes'
import { itemKey } from '../layout/homeLayout'
import { allApps } from '../layout/wideLayout'
import { PACKS, PAPERS, artOf, artUrl, lineIcon, packArts } from '../packs/packs'

const KEY = 'app:chat'
beforeAll(() => installFeatures(FEATURES))
beforeEach(() => {
  homePack.value = 'plain'
  packScope.value = 'all'
  for (const k of Object.keys(itemStyles)) delete itemStyles[k]
  for (const k of Object.keys(globalStyle)) delete globalStyle[k as keyof typeof globalStyle]
})

describe('首頁套組', () => {
  it('每一套都畫了所有 App 的圖示', () => {
    const keys = allApps([]).map(itemKey)
    expect(keys.length).toBeGreaterThan(10)
    for (const pack of ['cookie', 'blob', 'ink', 'plush'] as const) expect(keys.filter((k) => !artOf(pack, k))).toEqual([])
  })
  it('桌布預覽的底色和套組的 css 一樣', () => {
    for (const pack of PACKS.filter((p) => p !== 'glass')) {
      const css = fs.readFileSync(`src/shell/packs/${pack}.css`, 'utf8')
      expect([...css.matchAll(/--pack-paper: ([^;]+);/g)].map((m) => m[1])).toEqual([PAPERS[pack].day, PAPERS[pack].night])
    }
  })
  it('換套組就換圖示；單獨選的圖示優先', () => {
    const look = useItemLook(() => KEY)
    expect(look.value.art).toBe('')
    homePack.value = 'cookie'
    expect(look.value.art).toBe(artUrl('cookie/chat'))
    setItemStyle(KEY, { art: 'animals/fox' })
    expect(look.value.art).toBe(artUrl('animals/fox'))
    setItemStyle(KEY, { art: 'line/heart' })
    expect([look.value.art, look.value.line]).toEqual(['', 'heart'])
  })
  it('可以選套到哪裡：整個、只有桌面、只換圖示', () => {
    const look = useItemLook(() => KEY)
    homePack.value = 'cookie'
    const at = () => [deskPack.value, appPack.value]
    expect(at()).toEqual(['cookie', 'cookie'])
    packScope.value = 'home'
    expect(at()).toEqual(['cookie', 'plain'])
    packScope.value = 'icons'
    expect(at()).toEqual(['plain', 'plain'])
    expect(look.value).toMatchObject({ art: artUrl('cookie/chat'), pack: 'plain' })
    expect(decodeTheme(encodeTheme(snapshotNow('a')))?.packScope).toBe('icons')
    expect(decodeTheme(encodeTheme({ ...snapshotNow('a'), packScope: 'x' as never }))?.packScope).toBe('all')
  })
  it('玻璃一律整個套，不會只套一半', () => {
    homePack.value = 'glass'
    packScope.value = 'icons'
    expect([deskPack.value, appPack.value]).toEqual(['glass', 'glass'])
  })
  it('預設是純色；以前預設留下的玻璃換過來一次，之後自己選的就照選的', () => {
    expect(firstPack(undefined, false)).toBe('plain')
    expect(firstPack('nope', true)).toBe('plain')
    expect(firstPack('glass', false)).toBe('plain')
    expect(firstPack('glass', true)).toBe('glass')
    expect(firstPack('ink', false)).toBe('ink')
  })
  it('只改名字或圖示不會動到顏色邊框；重設外觀時名字留著', () => {
    const look = useItemLook(() => KEY)
    setItemStyle(KEY, { name: ' 我們的家 ', art: 'cookie/cat' })
    expect(look.value).toMatchObject({ name: '我們的家', custom: false })
    resetItem(KEY)
    expect(itemStyles[KEY]).toEqual({ name: ' 我們的家 ' })
    expect(look.value.touched).toBe(false)
  })
  it('套用到全部不會把名字、圖示、組件風格帶給別人', () => {
    setItemStyle(KEY, { name: 'x', art: 'cookie/cat', pack: 'blob', radius: 30 })
    applyToAll(KEY)
    expect(globalStyle).toEqual({ radius: 30 })
    expect(itemStyles[KEY]).toMatchObject({ name: 'x', art: 'cookie/cat' })
  })
  it('組件可以單獨換風格', () => {
    const look = useItemLook(() => 'widget:notes/latest')
    setItemStyle('widget:notes/latest', { pack: 'cookie' })
    expect(look.value).toMatchObject({ pack: 'cookie', ownLook: 'cookie' })
    homePack.value = 'cookie'
    expect(look.value.ownLook).toBeUndefined()
  })
  it('主題碼帶著套組；舊的或不認得的當成玻璃', () => {
    homePack.value = 'blob'
    const snap = snapshotNow('a')
    expect(decodeTheme(encodeTheme(snap))?.pack).toBe('blob')
    expect(decodeTheme(encodeTheme({ ...snap, pack: undefined }))?.pack).toBe('glass')
    expect(decodeTheme(encodeTheme({ ...snap, pack: 'nope' as never }))?.pack).toBe('glass')
  })
  it('不認得的圖示名稱不會壞掉', () => {
    expect(artUrl('cookie/nope')).toBe('')
    expect(lineIcon('line/nope')).toBe('')
    expect(packArts('animals').length).toBeGreaterThan(5)
  })
})
