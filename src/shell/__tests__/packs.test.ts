import fs from 'node:fs'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { installFeatures } from '@/core/feature'
import { FEATURES } from '@/features/registry'
import { applyToAll, deskPack, globalStyle, itemStyles, packAt, picks, resetItem, setItemStyle } from '../customize/store'
import { useItemLook } from '../composables/useItemLook'
import { decodeTheme, encodeTheme, picksOf } from '../customize/themeCode'
import { applyTheme, snapshotNow } from '../customize/themes'
import { itemKey } from '../layout/homeLayout'
import { allApps } from '../layout/wideLayout'
import { PACKS, PACK_PLACES, PAPERS, artOf, artUrl, lineIcon, packArts, readPicks } from '../packs/packs'

const KEY = 'app:chat'
beforeAll(() => installFeatures(FEATURES))
beforeEach(() => {
  Object.assign(picks, { home: 'plain', chat: 'plain', apps: 'plain', icons: false })
  for (const k of Object.keys(itemStyles)) delete itemStyles[k]
  for (const k of Object.keys(globalStyle)) delete globalStyle[k as keyof typeof globalStyle]
})

describe('首頁套組', () => {
  it('每一套都畫了所有 App 的圖示', () => {
    const keys = allApps([]).map(itemKey)
    expect(keys.length).toBeGreaterThan(10)
    for (const pack of PACKS.filter((p) => p !== 'plain' && p !== 'glass')) expect(keys.filter((k) => !artOf(pack, k))).toEqual([])
  })
  it('每一套在應用商城都有一句介紹', () => {
    const text = JSON.parse(fs.readFileSync('src/features/store/locales/zh-CN.json', 'utf8')) as { looks: { lines: object } }
    expect(Object.keys(text.looks.lines).sort()).toEqual([...PACKS].sort())
  })
  it('變數裡用到的圖都小於 4 KB，打包時才會嵌進樣式檔', () => {
    for (const pack of PACKS) {
      const css = fs.readFileSync(`src/shell/packs/${pack}.css`.replace('glass.css', 'app.css'), 'utf8')
      const used = [...css.matchAll(/url\('(\.\/art\/[^']+)'\)/g)].map((m) => m[1])
      expect(used.filter((f) => fs.statSync(`src/shell/packs/${f}`).size >= 4096)).toEqual([])
    }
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
    picks.home = 'cookie'
    expect(look.value.art).toBe(artUrl('cookie/chat'))
    setItemStyle(KEY, { art: 'animals/fox' })
    expect(look.value.art).toBe(artUrl('animals/fox'))
    setItemStyle(KEY, { art: 'line/heart' })
    expect([look.value.art, look.value.line]).toEqual(['', 'heart'])
  })
  it('桌面、聊天、其他 App 各用各的', () => {
    Object.assign(picks, { home: 'glass', apps: 'cookie' })
    expect(PACK_PLACES.map(packAt)).toEqual(['glass', 'plain', 'cookie'])
  })
  it('桌面可以只換圖示；沒有自己圖示的那幾套不受影響', () => {
    const look = useItemLook(() => KEY)
    Object.assign(picks, { home: 'cookie', icons: true })
    expect(deskPack.value).toBe('plain')
    expect(look.value).toMatchObject({ art: artUrl('cookie/chat'), pack: 'plain' })
    picks.home = 'glass'
    expect(deskPack.value).toBe('glass')
  })
  it('預設都是純色；存壞的那一項用純色', () => {
    const plain = { home: 'plain', chat: 'plain', apps: 'plain', icons: false }
    expect(readPicks(null)).toEqual(plain)
    expect(readPicks({ home: 'nope', icons: 'x' })).toEqual(plain)
    expect(readPicks({ home: 'glass', chat: 'ink', apps: 'glass', icons: true })).toEqual({ home: 'glass', chat: 'ink', apps: 'glass', icons: true })
  })
  it('舊版的一套加範圍換成分開的三個；以前預設的玻璃換成純色', () => {
    const from = (pack: string, scope?: string) => Object.values(readPicks(null, { pack, scope }))
    expect(from('cookie')).toEqual(['cookie', 'plain', 'cookie', false])
    expect(from('cookie', 'home')).toEqual(['cookie', 'plain', 'plain', false])
    expect(from('cookie', 'icons')).toEqual(['cookie', 'plain', 'plain', true])
    expect(from('glass')).toEqual(['plain', 'plain', 'plain', false])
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
    picks.home = 'cookie'
    expect(look.value.ownLook).toBeUndefined()
  })
  it('主題碼帶著三個地方的套組；舊的沒有分開記，聊天不動', () => {
    Object.assign(picks, { home: 'blob', chat: 'ink', apps: 'cookie', icons: true })
    const snap = snapshotNow('a')
    expect(decodeTheme(encodeTheme(snap))).toMatchObject({ pack: 'blob', chat: 'ink', apps: 'cookie', icons: true })
    expect(decodeTheme(encodeTheme({ ...snap, pack: 'nope' as never, chat: 'nope' as never }))).toMatchObject({ pack: 'glass' })
    const old = { ...snap, chat: undefined, apps: undefined, icons: undefined }
    expect(picksOf({ ...old, packScope: 'icons' })).toEqual({ home: 'blob', apps: 'plain', icons: true })
    expect(picksOf({ ...old, pack: undefined, packScope: 'home' })).toEqual({ home: 'glass', apps: 'glass', icons: false })
    applyTheme(old)
    expect(picks).toEqual({ home: 'blob', chat: 'ink', apps: 'blob', icons: false })
  })
  it('不認得的圖示名稱不會壞掉', () => {
    expect(artUrl('cookie/nope')).toBe('')
    expect(lineIcon('line/nope')).toBe('')
    expect(packArts('animals').length).toBeGreaterThan(5)
  })
})
