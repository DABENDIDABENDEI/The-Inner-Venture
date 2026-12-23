/* eslint-disable vue/one-component-per-file */
// 沒存的修改：關抽屜時先問；展開編輯的字會回到原本的欄位。
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/core/i18n'
import { BottomSheet, ExpandEditor, useDraft } from '@/ui'

afterEach(() => { document.body.innerHTML = '' })
const $ = <T extends HTMLElement>(s: string) => document.body.querySelector<T>(s)
const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }))

function sheet(dirty: boolean) {
  const open = ref(true)
  const onSave = vi.fn(() => { open.value = false })
  const onDiscard = vi.fn()
  const w = mount(defineComponent({
    setup: () => () => h(BottomSheet, { open: open.value, 'onUpdate:open': (v: boolean) => { open.value = v }, title: 'x', dirty, onSave, onDiscard }),
  }), { global: { plugins: [i18n] }, attachTo: document.body })
  return { w, open, onSave, onDiscard }
}
const ask = () => $('[role=alertdialog]')
const buttons = () => [...(ask()?.querySelectorAll('button') ?? [])]

describe('抽屜有沒存的修改', () => {
  it('沒改過就直接關', async () => {
    const s = sheet(false)
    $('.scrim')!.click()
    await nextTick()
    expect(s.open.value).toBe(false)
    s.w.unmount()
  })

  it.each([['點外面', () => $('.scrim')!.click()], ['關閉', () => $('.close')!.click()], ['Esc', esc]])('%s：先問，抽屜還在', async (_, close) => {
    const s = sheet(true)
    close()
    await nextTick()
    expect(s.open.value).toBe(true)
    expect(ask()).not.toBeNull()
    esc() // 等於「繼續編輯」：只關掉提醒
    await nextTick()
    expect(ask()).toBeNull()
    expect(s.open.value).toBe(true)
    s.w.unmount()
  })

  it('繼續編輯、不保存、保存各做各的', async () => {
    const s = sheet(true)
    const press = async (i: number) => { esc(); await nextTick(); buttons()[i].click(); await nextTick() }
    await press(0)
    expect(s.open.value).toBe(true)
    await press(1)
    expect(s.open.value).toBe(false)
    expect(s.onDiscard).toHaveBeenCalledTimes(1)
    expect(s.onSave).not.toHaveBeenCalled()
    s.open.value = true
    await nextTick()
    await press(2)
    expect(s.onSave).toHaveBeenCalledTimes(1)
    s.w.unmount()
  })
})

it('改了又改回來不算沒存', () => {
  const text = ref('a')
  const { dirty, mark } = useDraft(() => text.value)
  text.value = 'b'
  expect(dirty.value).toBe(true)
  text.value = 'a'
  expect(dirty.value).toBe(false)
  text.value = 'b'
  mark()
  expect(dirty.value).toBe(false)
})

it.each([false, true])('展開編輯的字回到欄位（lazy=%s 時等關掉才回）', async (lazy) => {
  const text = ref('old')
  const w = mount(defineComponent({
    setup: () => () => h(ExpandEditor, { modelValue: text.value, 'onUpdate:modelValue': (v: string) => { text.value = v }, lazy }),
  }), { global: { plugins: [i18n] }, attachTo: document.body })
  $('[data-part=expand-button]')!.click()
  await nextTick()
  const area = $<HTMLTextAreaElement>('[data-part=expand-editor] textarea')!
  expect(area.value).toBe('old')
  area.value = 'new'
  area.dispatchEvent(new Event('input'))
  await nextTick()
  expect(text.value).toBe(lazy ? 'old' : 'new')
  esc()
  await nextTick()
  expect(text.value).toBe('new')
  expect($('[data-part=expand-editor]')).toBeNull()
  w.unmount()
})
