import { describe, expect, it } from 'vitest'
import { framesOf, sharedPrefix } from '../composables/useReplay'
import { secretCount, secretsOf } from '../logic/secrets'
import { toneOf, viewOf, VIEWS } from '../logic/wall'
import { byDay, dayOf } from '../logic/when'
import { TONES, type PhoneRow } from '../types'

const row = (more: Partial<PhoneRow> = {}): PhoneRow => ({ id: 'x', shots: [], visits: [], songs: [], bills: [], calls: [], chats: [], ...more })

describe('藏起來的東西', () => {
  it('數得出有幾個、找到幾個；換掉之後找到的不多算', () => {
    const p = row({
      lock: { code: '1111', hint: '', open: '生日' }, draft: { text: '晚安', old: [], at: 1 },
      chats: [{ id: 'k', name: '小林', seed: 1, at: 1, lines: [{ from: 'him', text: '怕', gone: true }] }, { id: 'm', name: '妈妈', seed: 1, at: 1, lines: [{ from: 'him', text: '好' }] }],
      shots: [{ id: 's', what: '背影', at: 1, gone: 3, secret: '怕被看到' }, { id: 't', what: '猫', at: 1 }],
      secrets: ['lock', 'chat:k', 'shot:old'],
    })
    expect(secretsOf(p)).toEqual(['lock', 'draft', 'chat:k', 'shot:s'])
    expect(secretCount(p)).toEqual({ found: 2, all: 4 })
    expect(secretCount(row())).toEqual({ found: 0, all: 0 })
  })
})

describe('草稿重播', () => {
  it('一樣的開頭不重打，最後停在留著的那句', () => {
    expect(sharedPrefix('今天好累', '今天很想你')).toBe(2)
    const frames = framesOf({ old: ['我想你'], text: '我睡了' }).map((f) => f.text)
    expect(frames).toEqual(['我', '我想', '我想你', '我想', '我', '我睡', '我睡了'])
    expect(framesOf({ old: [], text: '' })).toEqual([])
  })
})

describe('桌布和日子', () => {
  it('照描述選風景；看不出來時同一支手機每次都一樣', () => {
    expect(VIEWS).toContain(viewOf('雨夜的窗'))
    expect(viewOf('海边的晚霞')).toBe('sea')
    expect(TONES).toContain(toneOf('someone'))
    expect(toneOf('someone')).toBe(toneOf('someone'))
    expect(toneOf('someone', { tone: 'moss' })).toBe('moss')
  })
  it('當天是第 1 天；同一天的放在一起', () => {
    const at = (d: number, h: number): number => new Date(2026, 11, d, h).getTime()
    expect([dayOf(at(30, 1), at(30, 23)), dayOf(at(29, 23), at(30, 1))]).toEqual([1, 2])
    expect(byDay([{ at: at(30, 9) }, { at: at(30, 1) }, { at: at(28, 5) }]).map((d) => d.rows.length)).toEqual([2, 1])
  })
})
