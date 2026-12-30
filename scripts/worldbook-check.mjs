// 只使用 Playwright 的空白瀏覽器資料。與 mobile-check.mjs 共用執行環境。
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const base = process.argv[2] ?? 'http://localhost:5173/'
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
const errors = []
page.setDefaultTimeout(8000)
page.on('pageerror', e => errors.push(e.message))
await page.addInitScript(() => {
  localStorage.setItem('baby:lock.enabled', 'false')
  localStorage.setItem('baby:locale', '"zh-TW"')
})
const go = route => page.goto(base + '#/app/' + route)
const find = selector => page.locator(selector)
const click = selector => find(selector).click()
const choice = name => page.getByRole('button', { name, exact: true }).click()
const screen = name => find('[data-screen="' + name + '"]').waitFor()
const field = () => find('main .field input').first()
const target = id => find('input[type=checkbox][value="' + id + '"]')
const preview = '.preview img'

async function upload(color, selector) {
  const buffer = await page.evaluate(fill => {
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 900
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = fill
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    return canvas.toDataURL().split(',')[1]
  }, color)
  await find('input[type=file]').setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer: Buffer.from(buffer, 'base64') })
  await verifyImage(selector, color)
}

async function verifyImage(selector, color) {
  await page.waitForFunction(async ({ selector, color }) => {
    const el = document.querySelector(selector)
    if (!el) return false
    const src = el.src || getComputedStyle(el).backgroundImage.split('"')[1]
    if (!src) return false
    const img = new Image()
    img.src = src
    try { await img.decode() } catch { return false }
    const ctx = document.createElement('canvas').getContext('2d')
    ctx.drawImage(img, 0, 0)
    const rgb = Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3)
    return img.width === 768 && rgb.indexOf(Math.max(...rgb)) === ['red', 'lime', 'blue'].indexOf(color)
  }, { selector, color })
}

async function storageCounts(expected) {
  const refs = await page.evaluate(() => new Promise((resolve, reject) => {
    const req = indexedDB.open('baby-content')
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result
      const images = db.transaction('records').objectStore('records').getAll(IDBKeyRange.bound('image:', 'image;'))
      images.onsuccess = () => { db.close(); resolve(images.result.map(img => img.refs).sort()) }
      images.onerror = () => reject(images.error)
    }
  }))
  assert.deepEqual(refs, expected)
}

/** 存檔、刪除後退回進來的地方，所以要從列表點進去。 */
async function openCard() {
  await go('character/home')
  await click('a[href*="character/edit?id=c1"]')
}

async function setAvatar(color) {
  await openCard()
  await find('.save:enabled').waitFor()
  await field().fill('小雨')
  await upload(color, '.ava [data-part=avatar]')
  await click('.save')
  await screen('character-list')
  await go('chat/room?id=him')
  await page.getByText('小雨', { exact: true }).waitFor()
  await verifyImage('[data-part=top-bar] .who', color)
}

async function edit() {
  await go('worldbook/home')
  await screen('worldbook-shelf')
  await find('.card .main').first().click()
  await click('.manage')
  await find('#book-form').waitFor()
}

async function save() {
  await click('[form=book-form]')
  await screen('worldbook-book')
}

async function checkBindings() {
  await setAvatar('red')
  await go('worldbook/home')
  await screen('worldbook-shelf')
  await click('.end a')
  await field().fill('星夜')
  await choice('指定角色')
  await target('c1').check()
  await verifyImage(preview, 'red')
  await save()
  await click('.end button')
  await find('[aria-modal=true] .field input').first().fill('星光條目')
  await click('[aria-modal=true] .btns button')
  await find('.card .title').waitFor()
  await page.reload()
  await page.getByText('星光條目', { exact: true }).waitFor()
  await setAvatar('blue')
  await go('worldbook/home')
  await screen('worldbook-shelf')
  await verifyImage('.card:first-child .spine img', 'blue')
  await edit()
  await target('c2').check()
  await find(preview).waitFor({ state: 'detached' })
  await choice('跟隨角色')
  await find('input[type=radio][value=c1]').check()
  await verifyImage(preview, 'blue')
  await save()
  await page.getByText('星光條目', { exact: true }).waitFor()
}

async function checkOverrides() {
  await edit()
  await verifyImage(preview, 'blue')
  await target('c1').uncheck()
  await find(preview).waitFor({ state: 'detached' })
  await target('c1').check()
  await choice('自選圖片')
  await upload('blue', preview)
  await save()
  await storageCounts([2])
  await setAvatar('lime')
  await storageCounts([1, 1])
  await edit()
  await verifyImage(preview, 'blue')
  await choice('自動')
  await target('c2').uncheck()
  await verifyImage(preview, 'lime')
  await save()
  await storageCounts([1])
  await openCard()
  await click('.end button')
  await click('[data-role=danger]')
  await screen('character-list')
  await edit()
  await storageCounts([])
  await page.getByText('暫不可用', { exact: true }).waitFor()
  assert.equal(await find(preview).count(), 0)
  await choice('內建封面')
  await choice('月亮貓')
  await save()
  await page.getByText('星光條目', { exact: true }).waitFor()
  await go('worldbook/home')
  await screen('worldbook-shelf')
  await page.reload()
  await find('.card:first-child .spine[data-design=moon]').waitFor()
  await edit()
  await choice('刪除世界書')
  await click('[data-role=danger]')
  await screen('worldbook-shelf')
  await find('.card').first().waitFor()
  assert.equal(await find('.card').count(), 3)
}

async function checkNewCard() {
  await page.setViewportSize({ width: 360, height: 740 })
  await go('character/home')
  await go('character/edit')
  await field().fill('Aster')
  await upload('red', '.ava [data-part=avatar]')
  await click('[data-back]')
  await choice('不儲存')
  await screen('character-list')
  await storageCounts([])
  await click('.end a')
  await field().fill('Aster')
  await find('input[type=file]').setInputFiles({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('invalid') })
  await find('.picker [role=alert]').waitFor()
  await upload('blue', '.ava [data-part=avatar]')
  await click('.save')
  await screen('character-list')
  await page.reload()
  await page.getByText('Aster', { exact: true }).click()
  await verifyImage('.ava [data-part=avatar]', 'blue')
  await choice('移除圖片')
  await click('.save')
  await screen('character-list')
  await storageCounts([])
  await go('worldbook/edit')
  await choice('指定角色')
  await page.getByText('Aster', { exact: true }).click()
  assert.equal(await find('.targets input:checked').count(), 1)
  await choice('指定對話')
  await target('club').check()
  await field().fill('Night')
  await save()
  await click('.manage')
  await target('club').waitFor()
  assert.equal(await target('club').isChecked(), true)
}

/** 次要關鍵字和正則：寫錯存不了；存好重新打開還在；預覽說得出是哪個條件沒過。 */
async function checkKeys() {
  await go('worldbook/home')
  await screen('worldbook-shelf')
  await find('.card .main').first().click()
  await click('.end button')
  const sheet = find('[aria-modal=true]')
  await sheet.locator('.field input').first().fill('鋼琴比賽')
  await sheet.getByLabel('關鍵字', { exact: true }).fill('/一起听(/i')
  await sheet.locator('[role=alert]').getByText('/一起听(/i').waitFor()
  assert.ok(await sheet.getByRole('button', { name: '儲存' }).isDisabled())
  await sheet.getByLabel('關鍵字', { exact: true }).fill('/一起.{0,2}听/i、New York')
  await sheet.locator('.field textarea').first().fill('下週比賽')
  await sheet.locator('summary').click()
  await sheet.getByLabel('次要關鍵字').first().fill('比赛')
  await sheet.getByRole('radio', { name: '全部出現', exact: true }).click()
  await sheet.getByRole('button', { name: '儲存' }).click()
  await sheet.waitFor({ state: 'detached' })
  await page.reload()
  await page.getByText('鋼琴比賽', { exact: true }).click()
  assert.equal(await sheet.getByLabel('關鍵字', { exact: true }).inputValue(), '/一起.{0,2}听/i、New York')
  await sheet.locator('summary').click()
  assert.equal(await sheet.getByLabel('次要關鍵字').first().inputValue(), '比赛')
  assert.equal(await sheet.getByRole('radio', { name: '全部出現', exact: true }).getAttribute('aria-checked'), 'true')
  await page.keyboard.press('Escape')
  await sheet.waitFor({ state: 'detached' })
  await click('.actions .preview')
  // 沒插入的收在「未插入的條目」裡。
  await page.getByText('但不符合次要關鍵字的條件').waitFor({ state: 'attached' })
}

try {
  await checkKeys()
  await checkBindings()
  await checkOverrides()
  await checkNewCard()
  assert.deepEqual(errors, [])
  console.log('Character, chat, book, image and reload checks passed')
} catch (error) {
  console.error(page.url(), (await find('body').innerText()).slice(0, 300))
  throw error
} finally {
  await browser.close()
}
