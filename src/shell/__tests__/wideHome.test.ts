// 寬畫面有自己的排版：改它不會動到手機那份。
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { installFeatures } from '@/core/feature'
import { FEATURES } from '@/features/registry'
import { moveItem } from '../composables/useHomeDrag'
import { pickSize, sideSize, sideSizes } from '../composables/useWidgetResize'
import { activePages, addItem, addPage, flipPages, pruneEmptyPages, pushToNextPage, addable, inSide, itemKey, layout, removeItem, resetLayout, setItemSize, surface, switchArea, upgradeWide, wide } from '../layout/layoutStore'
import { surfaceFor } from '../layout/surface'
import { allApps, WIDE_VERSION, defaultWide, migrateWide } from '../layout/wideLayout'

const keys = (page = 0) => activePages()[page].items.map(itemKey)
const PAPER = ['widget:diary/latest', 'widget:letters/mailbox', 'widget:games/continue', 'widget:sms/unread', 'widget:wallet/purse']
const widgets = () => keys().filter((k) => k.startsWith('widget:'))
beforeAll(() => installFeatures(FEATURES))
afterEach(() => { surface.value = 'phone'; resetLayout() })

it('夠寬也夠高才用寬畫面', () => {
  expect(surfaceFor(1220, 523)).toBe('wide')
  expect(surfaceFor(768, 1024)).toBe('wide')
  expect(surfaceFor(390, 844)).toBe('phone')
  expect(surfaceFor(932, 430)).toBe('phone')
})

describe('寬畫面的排版', () => {
  it('新增、刪除、拖動、改尺寸都不影響手機', () => {
    const phone = JSON.stringify(layout.pages)
    surface.value = 'wide'
    const [notes, photo, timer] = widgets()
    moveItem(timer, 0, notes)
    expect(widgets()).toEqual([timer, notes, photo])
    setItemSize(notes, '2x2')
    expect(wide.pages[0].items.find((i) => itemKey(i) === notes)).toMatchObject({ size: '2x2' })
    removeItem(photo)
    const added = addItem({ kind: 'widget', feature: 'photo-wall', widget: 'grid' }, 'wide')
    expect(widgets()).toEqual([added, timer, notes])
    expect(JSON.stringify(layout.pages)).toBe(phone)
  })

  it('重設排版兩邊都回到預設', () => {
    surface.value = 'wide'
    const before = keys()
    removeItem(before[0])
    resetLayout()
    expect(keys()).toEqual(before)
  })
})

describe('側邊欄和右邊', () => {
  it('組件和 App 都可以在兩邊之間搬', () => {
    surface.value = 'wide'
    for (const key of ['widget:calendar/month', 'app:chat']) {
      const before = inSide(key)
      switchArea(key)
      expect(inSide(key)).toBe(!before)
      expect([...keys(0), ...keys(1)].filter((k) => k === key)).toHaveLength(1)
    }
    moveItem('app:chat', 0, 'app:sms')
    expect(keys(0)[0]).toBe('app:chat')
  })
  it('右邊放不下就到下一頁；側邊欄不算一頁，空了也留著', () => {
    surface.value = 'wide'
    const phone = JSON.stringify(layout.pages)
    wide.pages = wide.pages.filter((p) => p.id !== 'p3')
    const last = keys().at(-1) as string
    pushToNextPage(last, 0)
    expect(flipPages().map((p) => p.id)).toEqual(['wide', 'p3'])
    expect(flipPages()[1].items.map(itemKey)).toEqual([last])
    switchArea('widget:calendar/month', 'p3')
    switchArea('widget:music/now-playing', 'p3')
    expect(flipPages()[1].items).toHaveLength(3)
    addPage()
    pruneEmptyPages()
    expect(wide.pages.map((p) => p.id)).toEqual(['wide', 'side', 'p3'])
    expect(JSON.stringify(layout.pages)).toBe(phone)
  })
  it('拿掉的 App 可以從新增清單加回來，和手機的 Dock 無關', () => {
    surface.value = 'wide'
    removeItem('app:chat')
    expect(addable.value.map(itemKey)).toContain('app:chat')
    addItem({ kind: 'app', feature: 'chat' }, 'wide')
    expect(keys()).toContain('app:chat')
  })
  it('每個 App 不是有圖示就是有組件代表', () => {
    const items = defaultWide().pages.flatMap((p) => p.items)
    const shown = items.map((it) => (it.kind === 'shell' ? it.id : it.feature))
    expect(allApps([]).filter((it) => it.kind === 'app' && !shown.includes(it.feature))).toEqual([])
    expect(new Set(items.map(itemKey)).size).toBe(items.length)
  })
  it('側邊欄同樣高的尺寸只留一種', () => {
    expect(sideSizes(['4x4', '4x2', '2x2'])).toEqual(['4x4', '4x2'])
    expect(sideSize('2x2', ['2x2', '4x2'])).toBe('4x2')
    const g = { colW: 250, gap: 0, rowH: 80, w: 250, h: 300, room: 0, column: true }
    expect(pickSize(['4x4', '4x2'], '4x4', g, 200, -150)).toBe('4x2')
  })
})

describe('舊的寬畫面排版', () => {
  const w = (feature: string, widget: string) => ({ kind: 'widget' as const, feature, widget })
  const old = (items: ReturnType<typeof w>[]) => ({ pages: [{ id: 'wide', header: 'small-clock' as const, items }] })
  it('沒改過的換成新預設', () => {
    expect(migrateWide(old([w('calendar', 'month'), w('notes', 'latest'), w('music', 'now-playing')]), [])).toEqual(defaultWide())
  })
  it('啟動時轉換存著的排版，再跑一次不會變', () => {
    Object.assign(wide, { v: undefined, ...old([w('notes', 'latest')]) })
    upgradeWide()
    const once = JSON.stringify(wide)
    expect(wide).toMatchObject({ v: WIDE_VERSION, pages: [{ id: 'wide' }, { id: 'side', items: [] }] })
    upgradeWide()
    expect(JSON.stringify(wide)).toBe(once)
  })
  it('改過的留著組件，日曆和音樂移到側邊欄，App 移到右邊', () => {
    const next = migrateWide(old([w('pomodoro', 'timer'), w('calendar', 'month')]), [{ kind: 'app', feature: 'store' }])
    const [first, side, ...rest] = next.pages.map((p) => p.items.map(itemKey))
    const right = [...first, ...rest.flat()]
    expect(side).toEqual(['widget:calendar/month'])
    expect(right[0]).toBe('app:store')
    expect(right.at(-1)).toBe('widget:pomodoro/timer')
    expect(right).toEqual(expect.arrayContaining(['app:music', 'app:notes', 'shell:settings']))
    expect(right).not.toContain('app:calendar')
    expect(migrateWide(next, [])).toBe(next)
  })
  it('第 2 版：側邊欄沒改過就放天氣組件，改過的在右邊加圖示', () => {
    const from = (side: ReturnType<typeof w>[]) => migrateWide({
      v: 2, pages: [{ id: 'wide', header: 'small-clock', items: [w('notes', 'latest')] }, { id: 'side', header: 'small-clock', items: side }],
    }, []).pages.map((p) => p.items.map(itemKey))
    expect(from([w('calendar', 'month'), w('music', 'now-playing')])).toEqual([['widget:notes/latest'], ['widget:calendar/month', 'widget:weather/now', 'widget:music/now-playing'], PAPER])
    expect(from([w('calendar', 'month')])).toEqual([['widget:notes/latest', 'app:weather'], ['widget:calendar/month'], PAPER])
    expect(from([w('weather', 'now')])).toEqual([['widget:notes/latest'], ['widget:weather/now'], PAPER])
  })
  it('第 3 版：只有一頁的多放一頁組件，已經有好幾頁的在最後一頁加圖示', () => {
    const page = (id: string, items: ReturnType<typeof w>[]) => ({ id, header: 'small-clock' as const, items })
    const from = (pages: ReturnType<typeof page>[]) => migrateWide({ v: 3, pages }, []).pages.map((p) => p.items.map(itemKey))
    expect(from([page('wide', []), page('side', [])])).toEqual([[], [], PAPER])
    expect(from([page('wide', []), page('side', []), page('p3', [w('notes', 'latest')])])).toEqual([[], [], ['widget:notes/latest', 'app:diary', 'app:letters', 'app:wallet']])
    expect(from([page('wide', [w('diary', 'latest'), w('letters', 'mailbox')]), page('side', [])])).toEqual([['widget:diary/latest', 'widget:letters/mailbox', 'app:wallet'], []])
  })
  it('第 4 版：最後一頁沒改過就放錢包組件，改過的加圖示', () => {
    const from = (last: ReturnType<typeof w>[]) => migrateWide({ v: 4, pages: [{ id: 'wide', header: 'small-clock', items: [] }, { id: 'side', header: 'small-clock', items: [] }, { id: 'p3', header: 'small-clock', items: last }] }, []).pages.at(-1)!.items.map(itemKey)
    expect(from([w('diary', 'latest'), w('letters', 'mailbox'), w('games', 'continue'), w('sms', 'unread')])).toEqual(PAPER)
    expect(from([w('diary', 'latest')])).toEqual(['widget:diary/latest', 'app:wallet'])
    expect(from([w('wallet', 'purse')])).toEqual(['widget:wallet/purse'])
  })
  it('東西太多時分成好幾頁，一個都不少', () => {
    const many = [w('pomodoro', 'timer'), w('notes', 'latest'), w('photo-wall', 'grid'), w('sms', 'unread'), w('games', 'continue')]
    const next = migrateWide(old(many), [])
    expect(next.pages.map((p) => p.id)).toEqual(['wide', 'side', 'p3'])
    const all = next.pages.flatMap((p) => p.items.map(itemKey))
    expect(all).toEqual(expect.arrayContaining(many.map(itemKey)))
    expect(new Set(all).size).toBe(all.length)
  })
})

it('右邊的組件拉過半排的一半就換尺寸', () => {
  const g = { colW: 200, gap: 24, halfW: 200, rowH: 112, w: 424, h: 224, room: 400 }
  expect(pickSize(['4x2', '2x2'], '4x2', g, -80, 0)).toBe('4x2')
  expect(pickSize(['4x2', '2x2'], '4x2', g, -120, 0)).toBe('2x2')
})
