import { createApp, h, type Ref } from 'vue'
import { createRouter, createWebHashHistory, RouterView } from 'vue-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { trackPages, useBack, useKept } from '../composables/usePages'

let back: (...gone: string[]) => Promise<void>
let tab: Ref<string>
const Page = {
  setup() {
    back = useBack(() => '/list')
    tab = useKept('tab', 'a')
    return () => h('p')
  },
}
const settled = (): Promise<void> => new Promise((done) => { setTimeout(done, 30) })

async function start(path: string) {
  window.history.replaceState(null, '', `#${path}`)
  const router = createRouter({ history: createWebHashHistory(), routes: [{ path: '/:any(.*)*', component: Page }] })
  trackPages(router)
  const app = createApp(() => h(RouterView, null, { default: ({ Component, route }: { Component: never; route: { fullPath: string } }) => h(Component, { key: route.fullPath }) }))
  app.use(router)
  await router.isReady()
  app.mount(document.createElement('div'))
  return { router, at: () => router.currentRoute.value.fullPath, stop: () => app.unmount() }
}

describe('返回', () => {
  beforeEach(() => { window.history.replaceState(null, '', '#/') })

  it('退回進來的那一頁，不是固定的上層', async () => {
    const { router, at, stop } = await start('/')
    await router.push('/settings')
    await router.push('/list')
    await back()
    await settled()
    expect(at()).toBe('/settings')
    stop()
  })
  it('跳過剛刪掉的東西的頁', async () => {
    const { router, at, stop } = await start('/')
    await router.push('/list')
    await router.push('/room?id=x1')
    await router.push('/settings?id=x1')
    await back('x1')
    await settled()
    expect(at()).toBe('/list')
    stop()
  })
  it('id 要整個一樣才算，不會誤跳別頁', async () => {
    const { router, at, stop } = await start('/')
    await router.push('/room?id=x12')
    await router.push('/card?id=x1')
    await back('x1')
    await settled()
    expect(at()).toBe('/room?id=x12')
    stop()
  })
  it('返回時分頁還在，重新點進來從頭開始', async () => {
    const { router, stop } = await start('/')
    await router.push('/list')
    tab.value = 'b'
    await router.push('/item')
    expect(tab.value).toBe('a')
    await back()
    await settled()
    expect(tab.value).toBe('b')
    await back()
    await settled()
    await router.push('/list')
    expect(tab.value).toBe('a')
    stop()
  })
})
