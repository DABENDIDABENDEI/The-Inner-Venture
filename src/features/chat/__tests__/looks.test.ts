import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import cn from '../locales/zh-CN.json'
import tw from '../locales/zh-TW.json'
import { BACKDROPS, BUBBLES, DEFAULT_LOOK, FRAMES, PHOTO, SIZES, tidyLook } from '../looks'

const css = (name: string): string => readFileSync(`src/features/chat/looks/${name}.css`, 'utf8')

describe('聊天裝扮', () => {
  it('每一款都有名字和樣子', () => {
    for (const { look } of [cn, tw]) {
      expect(Object.keys(look.bubbles).sort()).toEqual([...BUBBLES].sort())
      expect(Object.keys(look.frames).sort()).toEqual([...FRAMES].sort())
      expect(Object.keys(look.backdrops).sort()).toEqual([...BACKDROPS].sort())
    }
    for (const id of BUBBLES) expect(css('bubbles')).toContain(`[data-bubble='${id}'] [data-part='bubble']`)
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
})
