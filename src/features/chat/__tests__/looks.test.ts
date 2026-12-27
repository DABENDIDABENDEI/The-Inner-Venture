import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import cn from '../locales/zh-CN.json'
import tw from '../locales/zh-TW.json'
import { BACKDROPS, BUBBLES, DEFAULT_LOOK, FRAMES, lookImages, MINE, NEW_BUBBLE, PHOTO, SIZES, tidyLook, type MyBubble } from '../looks'

const css = (name: string): string => readFileSync(`src/features/chat/looks/${name}.css`, 'utf8')

describe('聊天裝扮', () => {
  it('每一款都有名字和樣子', () => {
    for (const { look } of [cn, tw]) {
      expect(Object.keys(look.bubbles).sort()).toEqual([...BUBBLES].sort())
      expect(Object.keys(look.frames).sort()).toEqual([...FRAMES].sort())
      expect(Object.keys(look.backdrops).sort()).toEqual([...BACKDROPS].sort())
    }
    for (const id of [...BUBBLES, MINE]) expect(css('bubbles')).toContain(`[data-bubble='${id}'] [data-part='bubble']`)
    for (const id of BACKDROPS.filter((x) => x !== 'plain')) expect(css('backdrops')).toContain(`[data-state='${id}']`)
  })
  it('手機桌布以外的背景都是實心的，換畫面不會透出上一頁', () => {
    expect(css('backdrops')).toMatch(/\[data-part='chat-backdrop'\] { background: var\(--room-bg/)
  })
  it('沒存過就是預設', () => {
    expect(tidyLook()).toEqual(DEFAULT_LOOK)
    expect(SIZES[DEFAULT_LOOK.size].text).toBe(16)
  })
  it('認不得的款式換回預設，其他照舊', () => {
    const look = tidyLook({ size: 99, bubble: { me: 'cat', him: 'gone' }, frame: { me: 'gone', him: 'moon' }, backdrop: 'mint' })
    expect(look).toEqual({ size: 1, bubble: { me: 'cat', him: 'plain' }, frame: { me: 'none', him: 'moon' }, backdrop: 'mint' })
  })
  it('自己的圖不見了就回到素色', () => {
    expect(tidyLook({ backdrop: PHOTO }).backdrop).toBe('plain')
    expect(tidyLook({ backdrop: PHOTO, photoId: 'x' })).toMatchObject({ backdrop: PHOTO, photoId: 'x' })
  })
  it('自訂只給做過的那一側用，換成別的款式也留著', () => {
    const look = tidyLook({ bubble: { me: MINE, him: MINE }, frame: { me: MINE, him: 'cat' }, myBubble: { me: NEW_BUBBLE }, myFrame: { him: { imageId: 'f', scale: 110, x: 5, y: -5 } } })
    expect(look).toMatchObject({ bubble: { me: MINE, him: 'plain' }, frame: { me: 'none', him: 'cat' }, myBubble: { me: NEW_BUBBLE }, myFrame: { him: { imageId: 'f', scale: 110 } } })
    expect(tidyLook(look)).toEqual(look)
  })
  it('自訂裡不合理的值會收回來，頭像框沒有圖就不算', () => {
    const odd = { bg: 'url(x)', text: '#123456', radius: 999, size: Number.NaN, art: 'x', corner: 'tl' } as unknown as MyBubble
    const look = tidyLook({ bubble: { me: MINE, him: 'plain' }, myBubble: { me: odd }, myFrame: { me: { imageId: '', scale: 1, x: 0, y: 0 } } })
    expect(look.myBubble?.me).toEqual({ ...NEW_BUBBLE, text: '#123456', radius: 24, corner: 'tl' })
    expect(look.myFrame).toBeUndefined()
  })
  it('用到的圖都列出來，存的時候才不會漏掉', () => {
    const look = tidyLook({ photoId: 'p', myBubble: { him: { ...NEW_BUBBLE, imageId: 'b' } }, myFrame: { me: { imageId: 'f', scale: 100, x: 0, y: 0 } } })
    expect(lookImages(look).filter(Boolean).sort()).toEqual(['b', 'f', 'p'])
  })
})
