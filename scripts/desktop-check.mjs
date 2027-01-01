// 使用獨立瀏覽器資料，檢查舊電腦偏好、滑鼠操作、設定切換和視窗縮放。
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { fakeMusic, listenOnce } from './fake-music.mjs'

const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const base = process.argv[2] ?? 'http://localhost:5173/'
const p = await browser.newPage({ viewport: { width: 1366, height: 768 } })
const errors = []
p.on('pageerror', e => errors.push(e.message))
p.setDefaultTimeout(5000)
const find = s => p.locator(s)
const click = s => find(s).click()
const screen = s => find(`[data-screen="${s}"]`).waitFor()
const back = () => click('[data-back]')
const active = i => find(`[data-part="page-dots"] button:nth-child(${i})[aria-current="page"]`).waitFor()

async function checkShell() {
  await p.addInitScript(() => localStorage.setItem('baby:desktop.fill', 'false'))
  await p.goto(base + '#/')
  await click('[data-part="lock-screen"] .hint')
  await find('[data-part="lock-screen"]').waitFor({ state: 'detached' })
  assert.deepEqual(await find('[data-part="phone"]').boundingBox(), { x: 0, y: 0, width: 1366, height: 768 })
  await checkNarrow()
  await checkWide()
  await click('[data-app="shell:settings"]')
  await screen('settings')
}

const keys = id => find(`[data-page=${id}] [data-home-key]`).evaluateAll(nodes => nodes.map(el => el.dataset.homeKey))
async function startDrag(key) {
  const r = await find(`.page [data-home-key="${key}"]`).boundingBox()
  await p.mouse.move(r.x + r.width / 2, r.y + 24)
  await p.mouse.down()
}

// 窄視窗還是手機的分頁：箭頭、滾輪、右鍵編輯和拖動。
async function checkNarrow() {
  await p.setViewportSize({ width: 700, height: 768 })
  await active(2)
  await click('.flip.prev')
  await active(1)
  await p.waitForFunction(() => document.querySelector('.pager').scrollLeft === 0)
  await p.mouse.move(60, 340)
  await p.mouse.wheel(0, 120)
  await active(2)
  await p.mouse.click(60, 500, { button: 'right' })
  await find('[data-part=edit-bar]').waitFor()
  const before = await keys('main')
  const [first, second] = before.filter(k => k.startsWith('app:'))
  const to = await find(`[data-page=main] [data-home-key="${first}"]`).boundingBox()
  await startDrag(second)
  await p.mouse.move(to.x + to.width / 2, to.y + 24, { steps: 12 })
  await find('[data-ghost]').waitFor()
  await p.waitForFunction(key => document.querySelector('[data-page=main] [data-part=app-icon]').dataset.app === key, second)
  await p.mouse.up()
  await find('[data-ghost]').waitFor({ state: 'detached' })
  await click('[data-part=edit-bar] .done')
  assert.deepEqual((await keys('main')).sort(), before.sort())
}

// 把一項拖到目標的中間；放開前回傳影子的寬度。
async function dragTo(key, target) {
  const to = await find(target).boundingBox()
  await startDrag(key)
  await p.mouse.move(to.x + to.width / 2, to.y + Math.min(to.height / 2, 300), { steps: 12 })
  await p.waitForTimeout(300)
  const ghost = (await find('[data-ghost]').boundingBox()).width
  await p.mouse.up()
  await find('[data-ghost]').waitFor({ state: 'detached' })
  return ghost
}

async function enterEdit() {
  await p.mouse.click(1355, 760, { button: 'right' })
  await find('[data-part=edit-bar]').waitFor()
}

// 寬畫面：兩區之間可以拖、可以用按鈕搬；改尺寸、刪掉、再加；手機那份排版不受影響。
async function checkWide() {
  await p.setViewportSize({ width: 1366, height: 768 })
  await find('[data-surface=wide]').waitFor()
  assert.equal(await find('[data-part=dock]').count(), 0)
  assert.equal(await find('.pager .page').count(), 2)
  const phone = () => p.evaluate(() => localStorage.getItem('baby:home.layout'))
  const saved = await phone()
  const [cal, music, notes] = ['widget:calendar/month', 'widget:music/now-playing', 'widget:notes/latest']
  assert.deepEqual(await keys('side'), [cal, 'widget:weather/now', music])
  for (const key of ['app:chat', 'shell:beautify', 'shell:settings', notes]) assert.ok((await keys('wide')).includes(key), key)

  // 第二頁清空後離開編輯就收起來，下面從只有一頁開始。
  await enterEdit()
  for (const key of await keys('p3')) await p.evaluate(k => document.querySelector(`[data-home-key="${k}"] .minus`).click(), key)
  await click('[data-part=edit-bar] .done')
  await p.waitForFunction(() => !document.querySelector('.flip, [data-part=page-dots]'))
  await enterEdit()
  // 先拿掉天氣，下面幾步只看日曆和音樂。
  await click('[data-home-key="widget:weather/now"] .minus')
  assert.deepEqual(await keys('side'), [cal, music])
  // 大組件拖進側邊欄：影子縮到放得下；App 也放得進去；側邊欄搬空以後還能再放回來。
  const sideWidth = (await find('[data-page=side]').boundingBox()).width
  assert.ok(await dragTo(notes, `[data-home-key="${cal}"]`) <= sideWidth + 1)
  assert.equal((await keys('side')).length, 3)
  await dragTo('app:chat', `[data-home-key="${cal}"]`)
  assert.equal(await find('[data-page=side] [data-part=side-app]').count(), 1)
  // 三個組件剛好排滿第一頁，App 放到後面，下面幾步都在第一頁操作。
  for (const key of await keys('side')) await dragTo(key, `[data-page=wide] [data-home-key] >> nth=${key.startsWith('app:') ? -1 : 0}`)
  assert.deepEqual(await keys('side'), [])
  await dragTo(music, '[data-page=side]')
  assert.deepEqual(await keys('side'), [music])
  // 拖到一半被取消：回到原本那一區。
  const right = await keys('wide')
  await startDrag(cal)
  const box = await find('[data-page=side]').boundingBox()
  await p.mouse.move(box.x + 100, box.y + 60, { steps: 12 })
  await p.waitForFunction(k => document.querySelector(`[data-page=side] [data-home-key="${k}"]`), cal)
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  await p.mouse.up()
  assert.deepEqual([await keys('side'), await keys('wide')], [[music], right])
  // 不想拖：點開以後用按鈕搬。
  await click(`[data-home-key="${cal}"] .cover`)
  await click('[data-part=switch-area]')
  await click('[data-part=customize-sheet] .done')
  assert.deepEqual(await keys('side'), [music, cal])

  // 往左拉一欄變小，再拉回來。
  const size = key => find(`[data-home-key="${key}"]`).getAttribute('data-size')
  const pull = async (key, dx, dy) => {
    const grip = find(`[data-home-key="${key}"] [data-part=resize-handle]`)
    await grip.scrollIntoViewIfNeeded()
    await p.waitForTimeout(250)
    const h = await grip.boundingBox()
    await p.mouse.move(h.x + 13, h.y + 13)
    await p.mouse.down()
    await p.mouse.move(h.x + 13 + dx, h.y + 13 + dy, { steps: 6 })
    await p.mouse.up()
  }
  for (const [dx, want] of [[-260, '2x2'], [260, '4x2']]) {
    await pull(notes, dx, 0)
    assert.equal(await size(notes), want)
  }
  await pull(cal, 0, -160)
  assert.equal(await size(cal), '4x2')

  // 拖到右邊緣停一下：多出第二頁；滾輪、箭頭、頁點都能換頁，側邊欄不動。
  const mover = (await keys('wide')).at(-1)
  await startDrag(mover)
  await p.mouse.move(1355, 400, { steps: 12 })
  await active(2)
  await p.mouse.move(1000, 500, { steps: 6 })
  await p.mouse.up()
  const second = await find('.pager .page').nth(1).getAttribute('data-page')
  assert.ok((await keys(second)).includes(mover))
  await p.mouse.wheel(0, -120)
  await active(1)
  await click('.flip.next')
  await active(2)
  await click('[data-part=page-dots] button:first-child')
  await active(1)
  assert.ok(await find('[data-part=side-bar]').isVisible())
  // 一直加組件：放不下的自動到後面的頁，沒有一頁要往下捲。
  for (let i = 0; i < 3; i++) {
    await click('[data-part=edit-bar] button.chip')
    await find('[aria-modal=true] [data-part=widget-pick] > button').first().click()
    await find('[aria-modal=true]').waitFor({ state: 'detached' })
  }
  await p.waitForFunction(() => [...document.querySelectorAll('.pager .page')].every(el => el.scrollHeight <= el.clientHeight + 1))
  assert.ok(await find('.pager .page').count() >= 3)
  for (const el of await find('.page [data-home-key*="#"]').evaluateAll(n => n.map(x => x.dataset.homeKey))) await p.evaluate(k => document.querySelector(`[data-home-key="${k}"] .minus`).click(), el)

  // App 可能已經被擠到後面的頁，所以數右邊全部的頁。
  const all = () => find('.pager [data-home-key]').evaluateAll(nodes => nodes.map(el => el.dataset.homeKey))
  const count = (await all()).length
  await find('.pager [data-app="app:store"] .minus').dispatchEvent('click')
  assert.equal((await all()).length, count - 1)
  await click('[data-part=edit-bar] button.chip')
  await find('[aria-modal=true] .row').first().waitFor()
  await p.keyboard.press('Escape')
  await find('[aria-modal=true]').waitFor({ state: 'detached' })
  await click('[data-part=edit-bar] .done')
  assert.equal(await phone(), saved)
  const kept = await all()
  await p.reload()
  await click('[data-part="lock-screen"] .hint')
  await find('[data-part="lock-screen"]').waitFor({ state: 'detached' })
  await find('.pager [data-home-key]').first().waitFor({ state: 'attached' })
  assert.equal((await all()).length, count - 1)
  assert.deepEqual(await all(), kept)
  assert.deepEqual(await keys('side'), [music, cal])
}

// 電腦的內頁要左右分欄：後面那塊在前面那塊的右邊，而且沒有蓋到。
async function checkPanes() {
  await fakeMusic(p)
  await listenOnce(p, base)
  const panes = [
    ['/beautify', '.tabs', '.track'], ['/app/calendar/home', '.month', '.day'], ['/app/sms/home', '.tabs', '.inside'],
    ['/app/music/player', '.stage', '.ly'], ['/app/pomodoro/home', '.peek', '.wrap'], ['/app/character/edit?id=c1', '.top', '.form'],
  ]
  for (const height of [523, 768]) {
    await p.setViewportSize({ width: 1220, height })
    for (const [hash, left, right] of panes) {
      await p.goto(`${base}#${hash}`)
      const boxes = async () => [await find(`[data-screen] ${left}`).first().boundingBox(), await find(`[data-screen] ${right}`).first().boundingBox()]
      await find(`[data-screen] ${right}`).first().waitFor()
      await p.waitForTimeout(350)
      const [a, b] = await boxes()
      assert.ok(a.x + a.width <= b.x + 1 && b.x + b.width <= 1220, `${hash} ${height} 沒有左右分欄`)
    }
    // 他的手機：密碼鍵盤整個在手機框裡。
    await p.goto(`${base}#/app/his-phone/phone?with=c1`)
    await click('.unlock')
    const frame = await find('[data-part=his-screen]').boundingBox()
    const key = await find('.keys button').last().boundingBox()
    assert.ok(key.y + key.height <= frame.y + frame.height, `密碼鍵盤超出 ${height}`)
  }
  await p.setViewportSize({ width: 1366, height: 768 })
  await p.goto(`${base}#/settings`)
  await screen('settings')
}

async function checkPreferences() {
  assert.doesNotMatch(await find('main').innerText(), /电脑版|電腦版/)
  const options = find('.choices button')
  await options.nth(4).click()
  await find('html[lang="zh-TW"]').waitFor()
  const switches = find('main [role=switch]')
  const previous = await switches.first().getAttribute('aria-checked')
  await switches.first().click()
  assert.notEqual(await switches.first().getAttribute('aria-checked'), previous)
  await options.nth(2).click()
  // 鎖屏有自己的檢查（lock-check.mjs），之後重新整理都不用再解鎖。
  await p.addInitScript(() => localStorage.setItem('baby:lock.enabled', 'false'))
  await p.reload()
  await screen('settings')
  assert.equal(await find('html').getAttribute('data-size'), 'large')
  assert.equal(await find('html').getAttribute('data-glass'), 'lite')
  assert.equal(await find('html').getAttribute('lang'), 'zh-TW')
  assert.equal(await switches.first().getAttribute('aria-checked'), 'true')
  await options.nth(1).click()
}

async function checkProfiles() {
  await click('[data-part=settings-profile] button')
  await screen('settings-api-edit')
  const name = find('[data-part=api-connection] input').first()
  await name.fill('A'.repeat(100))
  await click('[data-part=api-connection] .pick')
  await find('[role=dialog] [role=radio]').first().click()
  await back()
  await screen('settings')
  await click('.actions a')
  await screen('settings-api')
  await click('button[data-part=list-row]:not([data-set])')
  await screen('settings-api-edit')
  await name.fill('B')
  await back()
  await screen('settings-api')
  await back()
  await click('.actions button')
  await find('[role=radio]').last().click()
  assert.equal(await find('.edit h2').innerText(), 'B')
  await click('.edit')
  await screen('settings-api-edit')
  assert.equal(await name.inputValue(), 'B')
  await back()
  await screen('settings')
}

async function checkLayout() {
  await find('.choices button').nth(2).click()
  for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [1024, 768], [1920, 1080]]) {
    await p.setViewportSize({ width, height })
    await p.waitForFunction(() => document.querySelector('#app').clientHeight === innerHeight)
    const [left, right] = await Promise.all([find('.ai').boundingBox(), find('.display').boundingBox()])
    assert.equal(Math.abs(left.y - right.y) < 1, width >= 1024)
    const overflow = await find('main, .layout, .row, .choices, .profile, nav').evaluateAll(nodes =>
      nodes.filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.className))
    assert.deepEqual(overflow, [], String(width))
  }
  await p.setViewportSize({ width: 520, height: 520 })
  await p.mouse.move(260, 280)
  await p.mouse.wheel(0, 760)
  await p.waitForFunction(() => document.querySelector('main').scrollTop > 0)
  await click('summary')
  await find('.advanced [role=switch]').click()
  await click('a[href="#/settings/storage"]')
  await screen('settings-storage')
  await back()
  await screen('settings')
}

async function checkFeatureControls() {
  // 舊的功能管理網址轉到商城；關掉的 App 從桌面消失，再開就回來；商城自己不能關。
  await p.goto(base + '#/settings/features')
  await screen('store')
  assert.equal(await find('[data-part=list-row] a[href*="id=store"]').count(), 0)
  const chat = find('[data-part=list-row]').filter({ has: p.locator('a[href*="id=chat"]') }).getByRole('switch')
  const icon = find('[data-screen=home] [data-app="app:chat"]')
  for (const on of ['false', 'true']) {
    await chat.click()
    assert.equal(await chat.getAttribute('aria-checked'), on)
    await p.goto(base + '#/')
    await screen('home')
    await find('[data-app]').first().waitFor({ state: 'attached' })
    assert.equal(await icon.count() > 0, on === 'true')
    await p.goto(base + '#/app/store/home')
    await chat.waitFor()
  }
  for (const feature of ['notes', 'character']) {
    await p.goto(base + '#/app/' + feature + '/home')
    await click('[data-part=top-bar] a[data-part=button]')
    await screen(feature + '-edit')
  }
  await p.goto(base + '#/app/worldbook/home')
  await screen('worldbook-shelf')
  const book = find('main .card').first()
  assert.equal(await book.evaluate(el => getComputedStyle(el).backdropFilter), 'none')
  assert.equal(await book.evaluate(el => getComputedStyle(el).getPropertyValue('--glass-blur').trim()), 'none')
  const toggle = book.getByRole('switch')
  await toggle.hover()
  assert.notEqual(await toggle.evaluate(el => getComputedStyle(el).outlineStyle), 'none')
  await toggle.click()
  await book.locator('[role=switch][aria-checked=false]').waitFor()
  await book.locator('a').click()
  await screen('worldbook-book')
  await p.goto(base + '#/app/music/library')
  for (const [width, height] of [[1220, 530], [390, 760], [667, 320]]) {
    await p.setViewportSize({ width, height })
    await p.waitForFunction(() => document.querySelector('#app').clientHeight === innerHeight)
    const last = find('[role=tabpanel] .new')
    await last.click({ trial: true })
    const action = await last.boundingBox()
    assert.ok(action.y + action.height <= (await find('[data-part=mini-player]').boundingBox()).y)
    await click('[data-part=mini-player] .info')
    await find('[data-part=mini-player].open').waitFor()
    await p.keyboard.press('Escape')
    await find('[data-part=mini-player]:not(.open)').waitFor()
  }
  await p.goto(base + '#/app/sms/home')
  await click('[data-tab=unread]')
  await find('[data-tab=unread][aria-selected=true]').waitFor()
  await click('.notice')
  await find('.notice').waitFor({ state: 'detached' })
  await p.goto(base + '#/settings')
  await screen('settings')
}

try {
  await checkShell()
  await checkPanes()
  await checkPreferences()
  await checkProfiles()
  await checkFeatureControls()
  await checkLayout()
  assert.deepEqual(errors, [])
  console.log('Desktop mouse, preferences, profiles, feature controls and responsive settings passed')
} finally {
  await browser.close()
}
