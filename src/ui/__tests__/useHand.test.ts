import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import * as paper from '@/core/paper'
import { useHand } from '../composables/useHand'

const gate: ((ok: boolean) => void)[] = []
beforeEach(() => {
  vi.useFakeTimers()
  gate.length = 0
  vi.spyOn(paper, 'handReady').mockImplementation(() => new Promise((ok) => { gate.push(ok) }))
})
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks() })

function paperWith(first: string) {
  const text = ref(first)
  const wrapper = mount(defineComponent({ setup() {
    const ink = useHand(() => [['neat', text.value]])
    return () => h('p', { 'data-ink': ink.value }, text.value)
  } }))
  return { text, ink: () => wrapper.attributes('data-ink') }
}
const settle = async (ok: boolean): Promise<void> => { gate.splice(0).forEach((open) => open(ok)); await vi.advanceTimersByTimeAsync(0); await nextTick() }

describe('useHand', () => {
  it('swaps the whole text at once, and shows a plain font while waiting too long', async () => {
    const page = paperWith('晚上怕黑')
    expect(page.ink()).toBe('wait')
    await vi.advanceTimersByTimeAsync(500)
    expect(page.ink()).toBe('plain')
    await settle(true)
    expect(page.ink()).toBe('ready')
  })
  it('keeps the plain font when part of the font fails', async () => {
    const page = paperWith('晚上怕黑')
    await settle(false)
    expect(page.ink()).toBe('plain')
  })
  it('does not blink while someone is typing, but waits again for a new page', async () => {
    const page = paperWith('晚上')
    await settle(true)
    page.text.value = '晚上好'
    await nextTick()
    expect(page.ink()).toBe('ready')
    await settle(true)
    page.text.value = '今天胡椒买到了，你要的那一种。没有写卡片。'
    await nextTick()
    await nextTick()
    expect(page.ink()).toBe('wait')
  })
})
