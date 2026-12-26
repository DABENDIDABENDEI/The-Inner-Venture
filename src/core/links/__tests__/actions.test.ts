import { afterEach, describe, expect, it } from 'vitest'
import { installed, type FeatureManifest } from '@/core/feature'
import { chatLinks, runActions } from '../index'

const before = installed.value
afterEach(() => { installed.value = before })

describe('他能做的事', () => {
  it('設定裡用 label，做完後的提示用 done', async () => {
    installed.value = [{
      id: 'demo', name: 'demo.name', icon: 'star',
      chat: { actions: [{ tag: 'wave', label: 'demo.label', done: 'demo.done', guide: 'demo.guide', defaultOn: true, run: async () => {} }] },
    } as FeatureManifest]
    expect(chatLinks().map((l) => l.label)).toEqual(['demo.label'])
    expect(await runActions([{ tag: 'wave', text: '嗨' }], { chatId: 'a', characterId: 'c', charName: '他' })).toEqual(['demo.done'])
  })
})
