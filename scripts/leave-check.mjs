// 整頁編輯：有沒存的修改時，頂欄返回和瀏覽器返回都要先問；存好、刪掉、沒改過就直接離開。
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const base = process.argv[2] ?? 'http://localhost:5173/'
const cases = [
  { list: '/app/notes/home', open: 'main a[href*="edit"]', screen: 'notes-edit', field: 'input.title', save: 'main .save' },
  { list: '/app/character/home', open: 'main a[href*="edit"]', screen: 'character-edit', field: 'main .field input', save: 'main .save' },
  { list: '/app/worldbook/home', via: 'main .card a', open: '.manage', screen: 'worldbook-edit', field: 'main .field input', save: '[data-part=top-bar] [type=submit]' },
]

async function check({ list, via, open, screen, field, save }) {
  const page = await (await browser.newContext({ viewport: { width: 1220, height: 700 } })).newPage()
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => localStorage.setItem('baby:lock.enabled', 'false'))
  await page.goto(base + '#/')
  await page.goto(base + '#' + list)
  if (via) await page.locator(via).first().click()
  const editor = page.locator(`[data-screen=${screen}]`)
  const ask = page.locator('[role=alertdialog]')
  const choose = i => ask.locator('button').nth(i).click()
  const enter = async () => {
    await page.locator(open).first().click()
    await editor.waitFor()
    await page.waitForFunction(s => document.querySelector(s)?.value, field)
  }
  await enter()
  const before = page.locator(field).first()
  const original = await before.inputValue()
  await page.locator('[data-back]').click()
  await editor.waitFor({ state: 'detached' })

  for (const back of [() => page.locator('[data-back]').click(), () => page.goBack()]) {
    await enter()
    await before.fill('改了一半')
    await back()
    await ask.waitFor()
    await choose(0)
    await ask.waitFor({ state: 'detached' })
    assert.equal(await before.inputValue(), '改了一半')
    await back()
    await ask.waitFor()
    await choose(1)
    await editor.waitFor({ state: 'detached' })
  }
  await enter()
  assert.equal(await before.inputValue(), original)
  await before.fill('直接保存')
  await page.locator(save).first().click()
  await editor.waitFor({ state: 'detached' })
  assert.equal(await ask.count(), 0)
  await enter()
  await before.fill('從提醒保存')
  await page.goBack()
  await ask.waitFor()
  await choose(2)
  await editor.waitFor({ state: 'detached' })
  await page.getByText('從提醒保存').first().waitFor()
  assert.deepEqual(errors, [])
  console.log(screen, 'passed')
}

try {
  await Promise.all(cases.map(check))
} finally {
  await browser.close()
}
