// AI 整理記憶：先看結果，按了才取代；清空和刪除一定先問。
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n, registerMessages } from '@/core/i18n'
import zhCN from '../locales/zh-CN.json'
import SettingsScreen from '../screens/SettingsScreen.vue'
import type { ContactPatch } from '../types'

const HAND = '我手写的：第一次见面在水族馆'
const { repo, summarize, contact } = vi.hoisted(() => {
  const contact: { id: string; name: string; seed: number; memory?: string } = { id: 'him', name: '他', seed: 1 }
  const repo = {
    getThread: vi.fn(async () => ({ contact: { ...contact }, messages: [] })),
    update: vi.fn(async (_: string, patch: ContactPatch) => { Object.assign(contact, patch) }),
    clear: vi.fn(async () => {}),
    remove: vi.fn(async () => {}),
  }
  return { repo, contact, summarize: vi.fn<(thread: unknown) => Promise<string>>() }
})
vi.mock('../logic/memory', () => ({ summarize }))
vi.mock('@/core/ai', async (original) => ({ ...await original<object>(), aiReady: ref(true) }))
vi.mock('@/core/feature', async (original) => ({ ...await original<object>(), isUsable: () => false, loadRepo: async () => repo }))

let w: VueWrapper
const $ = <T extends HTMLElement>(s: string) => document.body.querySelector<T>(s)
const field = () => w.get<HTMLTextAreaElement>('.card textarea')
const press = async (s: string) => { $(s)!.click(); await flushPromises() }
const organize = async () => { await w.get('.card > button').trigger('click'); await flushPromises() }

beforeEach(async () => {
  vi.clearAllMocks()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  registerMessages('zh-CN', zhCN, 'chat')
  contact.memory = HAND
  summarize.mockResolvedValue('AI 整理的')
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:all(.*)*', component: SettingsScreen }] })
  await router.push('/app/chat/settings?id=him')
  w = mount(SettingsScreen, { global: { plugins: [i18n, router] }, attachTo: document.body })
  await flushPromises()
})
afterEach(() => {
  w.unmount()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('AI 整理他記得的事', () => {
  it('整理完只顯示結果，手寫的記憶不動', async () => {
    await organize()
    expect($('[data-memory=draft] p')!.textContent).toBe('AI 整理的')
    expect($('[data-memory=current] p')!.textContent).toBe(HAND)
    expect(field().element.value).toBe(HAND)
    expect(repo.update).not.toHaveBeenCalled()
  })

  it.each([['保留現在的', '[data-action=keep]'], ['關閉', '[data-part=sheet] .close'], ['點外面', '.scrim']])('%s：什麼都不改', async (_, button) => {
    await organize()
    await press(button)
    expect($('[data-part=sheet]')).toBeNull()
    expect(field().element.value).toBe(HAND)
    expect(repo.update).not.toHaveBeenCalled()
  })

  it('按「換成這份」才取代', async () => {
    await organize()
    await press('[data-action=accept]')
    expect(repo.update.mock.calls).toEqual([['him', { memory: 'AI 整理的' }]])
    expect(field().element.value).toBe('AI 整理的')
    expect($('[data-part=sheet]')).toBeNull()
  })

  it('整理時繼續打的字留著，取代後也不會晚一步蓋回來', async () => {
    let finish = (_: string) => {}
    summarize.mockReturnValue(new Promise((resolve) => { finish = resolve }))
    await organize()
    await field().setValue(`${HAND}，又补一句`)
    finish('AI 整理的')
    await flushPromises()
    expect($('[data-memory=current] p')!.textContent).toBe(`${HAND}，又补一句`)
    await press('[data-action=accept]')
    expect(repo.update.mock.calls.map((c) => c[1].memory)).toEqual([`${HAND}，又补一句`, 'AI 整理的'])
    expect(contact.memory).toBe('AI 整理的')
  })

  it.each([['失敗', () => summarize.mockRejectedValue(new Error('no'))], ['空的結果', () => summarize.mockResolvedValue('')]])('%s：不顯示結果，也不改記憶', async (_, setup) => {
    setup()
    await organize()
    expect($('[data-part=sheet]')).toBeNull()
    expect(field().element.value).toBe(HAND)
    expect(repo.update).not.toHaveBeenCalled()
  })

  it('存不進去時抽屜留著，原本的還在', async () => {
    await organize()
    repo.update.mockRejectedValueOnce(new Error('no'))
    await press('[data-action=accept]')
    expect($('[data-memory=draft]')).not.toBeNull()
    expect(field().element.value).toBe(HAND)
  })
})

it.each([[0, repo.clear], [1, repo.remove]])('不能復原的第 %i 個按鈕：先問，確認了才做', async (i, action) => {
  await w.findAll('.end [data-role=danger]')[i].trigger('click')
  expect(action).not.toHaveBeenCalled()
  const buttons = () => $('[role=alertdialog]')!.querySelectorAll('button')
  buttons()[0].click()
  await flushPromises()
  expect(action).not.toHaveBeenCalled()
  await w.findAll('.end [data-role=danger]')[i].trigger('click')
  buttons()[1].click()
  await flushPromises()
  expect(action).toHaveBeenCalledWith('him')
})
