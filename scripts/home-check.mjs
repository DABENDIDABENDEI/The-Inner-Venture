// 手機桌面：圖示和組件可以放到任意空格、其他不動、換頁、取消、自動排列、拉尺寸、放了桌布照片後的透明度。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'

const base = process.argv[2] ?? 'http://localhost:5173/'
const { page, find, runSteps } = await openWithFakeApi(base)
await page.setViewportSize({ width: 390, height: 760 })
const item = (key, id = 'main') => find(`.page[data-page=${id}] [data-home-key="${key}"]`)
const spots = (id = 'main') => page.evaluate((p) => Object.fromEntries([...document.querySelectorAll(`.page[data-page=${p}] [data-home-key]`)]
  .map((e) => [e.dataset.homeKey, getComputedStyle(e).gridArea.split(' / ').slice(0, 2).join(',')])), id)
const rest = (all, ...gone) => Object.fromEntries(Object.entries(all).filter(([k]) => !gone.includes(k)))
const settle = () => page.waitForTimeout(450)
const open = async () => { await page.goto(`${base}#/`); await item('app:store').waitFor(); await settle() }
const box = async (key, id) => { const b = await item(key, id).boundingBox(); return { ...b, cx: b.x + b.width / 2, cy: b.y + Math.min(b.height, b.width) / 2 } }

async function pick(key) {
  const b = await box(key)
  await page.mouse.move(b.cx, b.cy)
  await page.mouse.down()
  await page.mouse.move(b.cx + 9, b.cy, { steps: 2 })
}
async function drag(key, x, y) {
  await pick(key)
  await page.mouse.move(x, y, { steps: 8 })
  await settle()
  await page.mouse.up()
  await settle()
}
async function edit() {
  const b = await box('app:store')
  await page.mouse.move(b.cx, b.cy)
  await page.mouse.down()
  await find('[data-part=edit-bar]').waitFor()
  await page.mouse.up()
  await settle()
}

async function free() {
  await open()
  const before = await spots()
  await edit()
  const help = await box('shell:help')
  const settings = await box('shell:settings')
  const step = help.cx - settings.cx
  assert.equal(await find('[data-act=tidy]').count(), 0)
  // 放到最後一格空位：只有它動，原本的位置留著空格。
  await drag('app:games', help.cx + step, help.cy)
  const after = await spots()
  assert.equal(after['app:games'], `${before['shell:help'].split(',')[0]},4`)
  assert.deepEqual(rest(after, 'app:games'), rest(before, 'app:games'))
  // 放到有圖示的格子：兩個互換。
  await drag('app:games', help.cx, help.cy)
  const swapped = await spots()
  assert.equal(swapped['app:games'], after['shell:help'])
  assert.equal(swapped['shell:help'], after['app:games'])
  // 拖過一排再放回原位，經過的都不動。
  await pick('app:worldbook')
  const store = await box('app:store')
  for (const dx of [0, step, 2 * step, 3 * step]) { await page.mouse.move(store.cx + dx, store.cy, { steps: 4 }); await settle() }
  await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1 })))
  await page.mouse.up()
  await settle()
  assert.deepEqual(await spots(), swapped)
  await page.reload()
  await item('app:store').waitFor()
  assert.deepEqual(await spots(), swapped)
}
async function across() {
  await edit()
  const before = await spots()
  await pick('app:music')
  await page.mouse.move(384, 500, { steps: 6 })
  await item('widget:diary/latest', 'right').waitFor()
  await page.waitForFunction(() => Math.abs(document.querySelector('.page[data-page=right]').getBoundingClientRect().left) < 1)
  await page.mouse.move(200, 120, { steps: 6 })
  await page.waitForTimeout(700)
  await page.mouse.move(210, 640, { steps: 6 })
  await settle()
  await page.mouse.up()
  await settle()
  assert.equal(await find('.page:not([data-page=main]) [data-home-key="app:music"]').count(), 1)
  // 原本那一頁留著空格，其他都沒動。
  assert.deepEqual(await spots(), rest(before, 'app:music'))
}
async function tidy() {
  await page.evaluate(() => document.querySelector('.pager').scrollTo({ left: document.querySelector('.page[data-page=main]').offsetLeft, behavior: 'instant' }))
  await settle()
  await find('[data-act=tidy]').click()
  await settle()
  const all = Object.values(await spots())
  assert.equal(new Set(all).size, all.length)
  assert.equal(await find('[data-act=tidy]').count(), 0)
  await page.getByRole('button', { name: '完成' }).click()
}
async function resize() {
  await edit()
  const store = await box('app:store')
  const games = await box('app:games')
  await drag('app:store', games.cx, games.cy)
  const before = await spots()
  const handle = await item('widget:photo-wall/grid').locator('[data-part=resize-handle]').boundingBox()
  await page.mouse.move(handle.x + 12, handle.y + 12)
  await page.mouse.down()
  await page.mouse.move(handle.x + 180, handle.y + 12, { steps: 6 })
  await settle()
  const wide = await item('widget:photo-wall/grid').getAttribute('data-size')
  await page.mouse.move(handle.x + 12, handle.y + 12, { steps: 6 })
  await settle()
  await page.mouse.up()
  await settle()
  assert.deepEqual(await spots(), before, `size ${wide}`)
  assert.ok(store)
}
/** 放了照片以後，照片上的底色變淡、組件半透明；都可以調。 */
async function photo() {
  await page.evaluate(() => localStorage.setItem('baby:home.wallpaper', JSON.stringify({ day: 'data:image/gif;base64,R0lGODlhAQABAPAAAAD/AAAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==', night: '' })))
  await page.reload()
  await item('app:store').waitFor()
  const look = () => page.evaluate(() => ({
    veil: getComputedStyle(document.querySelector('[data-part=wallpaper] .veil')).opacity,
    dock: getComputedStyle(document.querySelector('[data-part=dock]')).backgroundColor,
    blur: getComputedStyle(document.querySelector('[data-part=dock]')).backdropFilter,
  }))
  const first = await look()
  assert.equal(first.veil, '0.25')
  assert.match(first.dock, /0\.65/)
  assert.equal(first.blur, 'none')
  await page.goto(`${base}#/beautify`)
  await page.getByRole('tab', { name: '壁纸' }).click()
  await page.getByRole('slider', { name: '组件透明度' }).fill('80')
  await page.getByRole('slider', { name: '组件背后模糊' }).fill('12')
  await open()
  const next = await look()
  assert.match(next.dock, /0\.2\b/)
  assert.equal(next.blur, 'blur(12px)')
}
await runSteps([free, across, tidy, resize, photo], 'Free placement, swapping, other pages, cancel, tidy, resize and see-through home passed')
