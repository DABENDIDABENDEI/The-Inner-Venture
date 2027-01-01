// Run against Vite with the same environment-provided Playwright as screenshots.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fakeMusic, listenOnce } from './fake-music.mjs'

const { chromium } = createRequire(import.meta.url)('playwright')
const base = process.argv[2] ?? 'http://127.0.0.1:3000/'
const all = [...new Set(JSON.parse(readFileSync('scripts/screens.json', 'utf8')).map(s => s.hash))]
// --part=1/3：只跑其中一段，幾段可以同時跑。
const [part, parts] = (process.argv.find(a => a.startsWith('--part='))?.slice(7) ?? '1/1').split('/').map(Number)
const routes = new Set(all.slice(Math.floor(all.length * (part - 1) / parts), Math.floor(all.length * part / parts)))
const sizes = [
  [320, 568], [360, 800], [375, 667], [390, 844], [393, 852], [414, 896],
  [430, 932], [768, 1024], [1024, 768], [1220, 523], [1280, 481], [1280, 720], [1920, 1080], [667, 320],
]
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const page = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
page.setDefaultTimeout(5000)
// 鎖屏另外測；這裡直接進畫面。
await page.addInitScript(() => localStorage.setItem('baby:lock.enabled', 'false'))
const failures = []
page.on('pageerror', e => failures.push(e.message))
const pause = ms => page.waitForTimeout(ms)
const modal = page.locator('[aria-modal=true]')
async function go(route) {
  await page.goto(base + '#' + route)
  await page.waitForFunction(r => decodeURI(location.hash.slice(1)) === r, route)
  await pause(300)
  await page.waitForSelector('[data-screen]:not([data-screen=pending])')
}

async function resize(width, height) {
  await page.setViewportSize({ width, height })
  await page.waitForFunction(() => Math.abs(document.querySelector('#app').clientHeight - innerHeight) < 2)
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
}

function inspect() {
  const phone = document.querySelector('[data-part=phone]').getBoundingClientRect()
  const screen = document.querySelector('[data-screen]:not([data-screen=pending])')
  const errors = []
  if (!screen.innerText.trim() || screen.dataset.screen === 'unavailable') errors.push('missing screen')
  if (document.documentElement.scrollHeight > innerHeight + 1 || document.documentElement.scrollWidth > innerWidth + 1) errors.push('document overflow')
  const fixed = '[aria-modal=true],form[data-part=input],[aria-modal=true] footer,[aria-modal=true] .actions,[data-screen=home] > .foot,[data-part=top-bar],[data-part=dock]'
  for (const el of document.querySelectorAll(fixed + ',[data-screen],main,.page,.panel,.col,.body,.scroll,.log,.bar,.form,.tabs,.bottom,.grid,.list,.composer')) {
    const rect = el.getBoundingClientRect()
    if (!rect.width || rect.right <= phone.left || rect.left >= phone.right) continue
    const s = getComputedStyle(el)
    if (el.scrollWidth > el.clientWidth + 2 && !/scroll|auto/.test(s.overflowX)) errors.push(el.className + ' width')
    if (el.matches('[data-screen],main,.col,[aria-modal=true]') && el.scrollHeight > el.clientHeight + 3 && !/scroll|auto/.test(s.overflowY)) errors.push(el.className + ' height')
    if (el.matches(fixed) && (rect.bottom > phone.bottom + 1.5 || rect.top < phone.top - 1.5)) errors.push(el.className + ' bounds')
  }
  // 靠在框線上的開關不會造成 overflow，需要直接量可見控制項與外框的距離。
  for (const el of document.querySelectorAll('[role=switch], [data-screen=store] .open, [data-screen=music-library] .row[data-state=active] .ib svg')) {
    const rect = el.getBoundingClientRect()
    const card = el.closest('[data-part=glass-card], [data-part=settings-group], [data-part=sheet]')
      ?? el.closest('[data-part=list-row], [role=tabpanel]')
    if (!rect.width || !card) continue
    const frame = card.getBoundingClientRect()
    const gap = frame.right - rect.right
    const scale = frame.width / card.offsetWidth
    if (gap < 14 * scale) errors.push(`${card.dataset.part || card.className} right inset ${gap}px`)
    const cover = card.querySelector('.spine')
    if (cover && Math.abs(cover.getBoundingClientRect().left - frame.left - gap) > 1) {
      errors.push('uneven book cover and switch insets')
    }
    if (screen.dataset.screen === 'worldbook-book' && !document.querySelector('[aria-modal=true]')) {
      const visible = screen.querySelector('main').getBoundingClientRect()
      const y = rect.top + rect.height / 2
      if (y >= visible.top && y < visible.bottom && !el.contains(document.elementFromPoint(rect.left + rect.width / 2, y))) {
        errors.push('worldbook entry switch covered')
      }
    }
  }
  for (const cover of document.querySelectorAll('[data-screen=music-library] .row [data-part=cover]')) {
    if (cover.closest('.row').clientHeight < cover.offsetHeight) errors.push('music row squeezed below cover height')
  }
  return errors
}

// Safari's expanded toolbars leave much less height than the physical screen.
// Check every page, including the ones outside the horizontal viewport.
async function checkDesktop(width, height) {
  if (width >= 760 && height >= 481) return checkWide(width, height)
  await page.waitForSelector('[data-page=left] .days', { state: 'attached' })
  await page.waitForSelector('[data-page=right] [role=slider]', { state: 'attached' })
  await page.evaluate(() => document.fonts.ready)
  const overflow = await page.locator('.pager > [data-page]').evaluateAll(pages => pages.map(el => ({
    page: el.dataset.page,
    excess: el.scrollHeight - el.clientHeight,
    clipped: [...el.querySelectorAll('[data-part=app-label], [data-part=widget]')].some(item =>
      item.getBoundingClientRect().bottom > el.getBoundingClientRect().bottom + 1),
  })))
  assert.equal(overflow.length, 3)
  for (const result of overflow) {
    if (result.excess > 0 || result.clipped) failures.push({ width, height, ...result })
  }
}

// 寬畫面：側邊欄加右邊的格子。可以往下捲，但組件不能互相重疊、內容不能超出自己的卡片。
async function checkWide(width, height) {
  await page.waitForSelector('[data-page=side] .days')
  await page.waitForSelector('[data-page=side] [role=slider]')
  await page.waitForSelector('[data-page=wide] [data-part=glass-card]')
  const errors = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-part=home-board] > *, [data-page=side] > *')]
    const out = []
    const side = document.querySelector('[data-part=side-bar]').getBoundingClientRect()
    for (const [i, el] of cards.entries()) {
      const a = el.getBoundingClientRect()
      const card = el.querySelector('[data-part=glass-card]')
      const label = el.querySelector('[data-part=app-label]')
      if (label && label.getBoundingClientRect().bottom > a.bottom + 1) out.push(el.dataset.homeKey + ' label overflows')
      if (card && (card.scrollHeight > card.clientHeight + 1 || card.scrollWidth > card.clientWidth + 1 || card.getBoundingClientRect().bottom > a.bottom + 1)) out.push(el.dataset.homeKey + ' overflows')
      if (el.closest('[data-page=wide]') && a.left < side.right) out.push(el.dataset.homeKey + ' under side bar')
      for (const other of cards.slice(i + 1)) {
        const b = other.getBoundingClientRect()
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push('widgets overlap')
      }
    }
    return out
  })
  if (errors.length) failures.push({ width, height, errors })
}

async function desktop() {
  await go('/')
  for (const [width, height] of [...sizes, [393, 648], [390, 642], [375, 550], [390, 720], [390, 642]]) {
    await resize(width, height)
    await checkDesktop(width, height)
  }
}

async function sweep(route) {
  for (const [width, height] of sizes) {
    await resize(width, height)
    if (route === '/') await checkDesktop(width, height)
    // 剛開的開發伺服器會自己重新整理一次，等畫面回來再量。
    await page.waitForSelector('[data-screen]:not([data-screen=pending])')
    const errors = await page.evaluate(inspect)
    if (errors.length) failures.push({ route, width, errors })
  }
  console.log(route, failures.length)
}

async function checkDialog(name) {
  await modal.waitFor()
  await pause(260)
  assert.equal(await page.locator('.view[inert]').count(), 1)
  for (const [width, height] of [[320, 568], [667, 320]]) {
    await resize(width, height)
    const errors = await page.evaluate(inspect)
    if (errors.length) failures.push({ name, width, errors })
  }
  await page.keyboard.press('Escape')
  await modal.waitFor({ state: 'detached' })
  assert.equal(await page.locator('.view[inert]').count(), 0)
  console.log(name, 'closed')
}

async function dialogs() {
  for (const [route, selector] of [
    ['persona/home', '.end button'], ['photo-wall/home', 'button.card'],
    ['notes/edit?id=n1', '.end button'], ['character/edit?id=c1', '.end button'],
    ['prompts/home', 'button.main'], ['space/home', 'button.compose'],
    ['worldbook/book?id=b1', '.end button'], ['pomodoro/home', '.dock button:last-child'],
    ['music/player?together=1', null], ['chat/group?id=club', '[data-act=add]'], ['chat/group?id=club', '[data-member=c1]'],
  ]) {
    await go('/app/' + route)
    if (selector) await page.locator(selector).first().click()
    await checkDialog(route)
  }
  await go('/beautify')
  for (const [index, selector] of [[0, '.wide'], [0, '.half'], [4, 'button.pill']]) {
    await page.getByRole('tab').nth(index).click()
    await pause(450)
    await page.getByRole('tabpanel').nth(index).locator(selector).first().click()
    await checkDialog('theme ' + selector)
  }
}

async function gestures() {
  const client = await page.context().newCDPSession(page)
  function touch(type, ...points) {
    return client.send('Input.dispatchTouchEvent', {
      type: 'touch' + type, touchPoints: points.map(([x, y]) => ({ x, y })),
    })
  }
  async function swipe(x, y, dx, dy) {
    await touch('Start', [x, y])
    for (let i = 1; i <= 6; i++) {
      await touch('Move', [Math.round(x + dx * i / 6), Math.round(y + dy * i / 6)])
    }
    await touch('End')
    await pause(310)
  }
  await go('/app/store/item?id=music')
  await swipe(8, 210, 40, 1)
  assert.match(page.url(), /store\/item/)
  await swipe(8, 210, 15, 100)
  assert.match(page.url(), /store\/item/)
  await swipe(8, 210, 125, 2)
  assert.match(page.url(), /store\/home/)

  await go('/dev/gallery')
  await page.getByText('打开弹窗', { exact: true }).click()
  await swipe(8, 210, 120, 1)
  assert.equal(await modal.count(), 0)
  assert.match(page.url(), /gallery/)
  await page.getByText('打开抽屉', { exact: true }).click()
  await pause(260)
  const header = await page.locator('.head[data-sheet-handle]').boundingBox()
  await swipe(100, header.y + 3, 0, 92)
  assert.equal(await modal.count(), 0)

  await go('/app/chat/room?id=him')
  const input = page.locator('textarea')
  await input.focus()
  await resize(390, 401)
  assert.ok(await page.locator('html[data-keyboard]').count())
  const box = await input.boundingBox()
  assert.ok(box.y + box.height <= 401)
  await resize(390, 844)
  assert.equal(await page.locator('html[data-keyboard]').count(), 0)
  assert.equal(await page.locator('#app').evaluate(el => el.clientHeight), 844)
  await page.evaluate(() => {
    const style = document.documentElement.style
    for (const side of ['left', 'right', 'top', 'bottom']) style.setProperty('--safe-area-inset-' + side, '24px')
  })
  await resize(844, 390)
  const phone = await page.locator('[data-part=phone]').boundingBox()
  assert.equal(phone.x, 24)
  assert.equal(phone.width, 844 - 48)
  const composer = await page.locator('form[data-part=input]').boundingBox()
  assert.equal(composer.y + composer.height, 390 - 24 - 6)
  await resize(390, 844)
  await page.reload()

  await listenOnce(page, base)
  await go('/app/music/player')
  const slider = page.getByRole('slider')
  const rect = await slider.boundingBox()
  await swipe(rect.x + 2, rect.y + 8, rect.width * 0.8, 1)
  assert.match(page.url(), /player/)
  assert.ok(+await slider.getAttribute('aria-valuenow') > 0.7 * +await slider.getAttribute('aria-valuemax'))

  await go('/beautify')
  await page.getByRole('tab').nth(1).click()
  await pause(500)
  const track = await page.locator('[data-swipeable]').boundingBox()
  await swipe(track.x + 8, track.y + 40, 210, 2)
  assert.match(page.url(), /beautify/)

  await go('/')
  await swipe(8, 290, 200, 2)
  assert.match(page.url(), /#\/$/)
  await page.reload()
  await pause(650)
  const icon = await page.locator('[data-page=main] [data-part=app-icon]').first().boundingBox()
  const point = [icon.x + 20, icon.y + 20]
  await touch('Start', point)
  await pause(900)
  await touch('End')
  await pause(300)
  assert.equal(await page.locator('[data-part=edit-bar]').count(), 1)
  assert.equal(await modal.count(), 0)
  await page.touchscreen.tap(...point)
  await checkDialog('customize')
  await page.locator('[data-part=edit-bar] button.chip').click()
  await checkDialog('add item')
  console.log('Gesture, safe area and keyboard simulation passed')
}

// 桌面不能自己跳：從 App 回來的第一幀就要和離開前一樣，進出編輯時每個圖示和組件都不動。
async function stable() {
  await go('/')
  await resize(390, 641)
  await page.waitForSelector('[data-page=left] .days', { state: 'attached' })
  await page.waitForSelector('[data-page=main] .cell')
  // 歌曲資料到了才有這句，組件的高度也才確定。
  await page.waitForSelector('[data-page=right] [data-feature=music] .quote', { state: 'attached' })
  await pause(300)
  const moved = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms))
    const spots = () => Object.fromEntries([...document.querySelectorAll('.pager [data-home-key], [data-part=dock]')].map(el => {
      const r = el.getBoundingClientRect()
      return [el.dataset.homeKey ?? 'dock', `top ${Math.round(r.top)}, height ${Math.round(r.height)}, photos ${el.querySelectorAll('.cell').length}`]
    }))
    const watch = async (name, frames) => {
      for (let i = 0; i < frames; i++) {
        await new Promise(r => requestAnimationFrame(r))
        const now = spots()
        const key = Object.keys(before).find(k => before[k] !== now[k])
        if (key) return out.push(`${name}, frame ${i}: ${key} ${before[key]} -> ${now[key]}`)
      }
    }
    const out = []
    const before = spots()
    if (getComputedStyle(document.querySelector('[data-page=main] [data-part=app-label]')).userSelect !== 'none') out.push('home text selectable')
    document.querySelector('[data-page=main] [data-app="app:persona"]').click()
    await wait(500)
    document.querySelector('[data-back]').click()
    await watch('back from app', 30)
    await wait(300)
    const icon = document.querySelector('[data-page=main] [data-part=app-icon]')
    const { x, y } = icon.getBoundingClientRect()
    const press = type => icon.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, isPrimary: true, clientX: x + 20, clientY: y + 20 }))
    press('pointerdown')
    await wait(850)
    press('pointerup')
    if (!document.querySelector('[data-part=edit-bar]')) out.push('edit mode did not open')
    await watch('enter edit', 30)
    document.querySelector('[data-part=edit-bar] .done')?.click()
    await watch('leave edit', 30)
    return out
  })
  assert.deepEqual(moved, [])
  console.log('Home stays still')
}

try {
  // 音樂先聽過一首、收藏幾首，畫面才有東西可以量。
  await fakeMusic(page)
  // 手勢那一段要看返回鍵，不能先逛過別的畫面，它自己會聽。
  if (!process.argv.includes('--gestures')) await listenOnce(page, base)
  if (process.argv.includes('--desktop')) await desktop()
  else if (process.argv.includes('--stable')) await stable()
  else if (process.argv.includes('--gestures')) await gestures()
  else if (process.argv.includes('--dialogs')) await dialogs()
  else {
    for (const route of routes) {
      await go(route)
      await sweep(route)
      // 「一起聽」、天氣的選城市和還沒開始的遊戲會自動開啟彈窗，先關閉，避免返回手勢守衛攔下下一次切頁。
      if (['/app/music/player?together=1', '/app/weather/home?pick=1'].includes(route)) await modal.waitFor()
      if (await modal.count()) {
        await page.keyboard.press('Escape')
        await modal.waitFor({ state: 'detached' })
        assert.equal(await page.locator('.view[inert]').count(), 0)
      }
    }
    if (part === parts) {
      await go('/app/his-phone/phone?with=c1')
      await page.locator('.unlock').click()
      for (const digit of '0520') await page.locator('.keys').getByText(digit, { exact: true }).click()
      await page.waitForSelector('[data-app=memo]')
      await sweep('his-phone-home')
      // 每個 App 的清單和點進去的那一頁。
      const inside = { memo: '.memo', album: '.shot', chats: '.chat', browser: '', wallet: '', usage: '', music: '' }
      for (const [id, first] of Object.entries(inside)) {
        await page.locator('[data-app=' + id + ']').click()
        await page.waitForSelector('[data-screen=his-phone-' + id + ']')
        await sweep(id)
        if (first) {
          await page.locator(first).nth(1).click()
          await page.waitForFunction(() => location.hash.includes('item='))
          await sweep(id + '-item')
        }
        await page.locator('[data-act=home]').click()
        await page.waitForSelector('[data-app=memo]')
      }
    }
    console.log((routes.size + (part === parts ? 11 : 0)) * sizes.length, 'layout checks')
  }
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
}
