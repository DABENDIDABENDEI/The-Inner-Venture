// 幫助與自檢的整條路：沒有 API 時當搜尋用 → 自檢帶去設定 → 有 API 時由 AI 照說明回答、前往頁面、停止、失敗改列說明 → 處理自檢的問題。用假的 API。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'

const base = process.argv[2] ?? 'http://localhost:5173/'
const { page, sent, answer, find, say, systemOf, until, setApi, runSteps } = await openWithFakeApi(base)
await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
const open = async (query = '') => { await page.goto(`${base}#/help${query}`); await find('[data-screen=settings-help]').waitFor() }
const tab = (name) => page.getByRole('tab', { name }).click()
const row = (id) => find(`[data-check=${id}]`)
const state = (id, want) => find(`[data-check=${id}][data-state=${want}]`).waitFor()
const clear = () => page.getByRole('button', { name: '清除记录' }).click()

async function noApi() {
  await open()
  await page.getByText('常见问题').first().waitFor()
  await find('[data-faq="about/start"] summary').click()
  await find('[data-faq="about/start"] p').waitFor()
  await say('字好小')
  await find('.log [data-faq="settings/size"]').waitFor()
  await say('今晚吃火锅')
  await until('没有找到相关的帮助内容，请换个说法，或在下方按功能查看。')
  assert.equal(sent.length, 0)
  await clear()
  await find('[data-topic=worldbook]').click()
  await find('[aria-modal=true] [data-faq="worldbook/unused"] summary').click()
  await find('[aria-modal=true]').getByRole('button', { name: '前往世界书' }).click()
  await find('[data-screen^=worldbook]').first().waitFor()
}
async function checkWithoutApi() {
  await open('?tab=check')
  await tab('自检')
  await state('api', 'bad')
  await state('backup', 'bad')
  await state('network', 'ok')
  await state('storage', 'ok')
  await row('api').getByRole('button').click()
  await find('[data-screen=settings-api-edit]').waitFor()
}
/** 從日曆的「?」過來：帶著日曆的說明，回答邊寫邊顯示，代號變成按鈕。 */
async function fromPage() {
  await setApi()
  await page.goto(`${base}#/app/calendar/home`)
  await page.getByRole('button', { name: '使用说明' }).click()
  await find('[aria-modal=true]').getByRole('button', { name: '询问更多' }).click()
  await find('[data-screen=settings-help]').waitFor()
  await page.getByText('关于日历').waitFor()
  answer.text = '点击日期，再点击「新增」。\n[[calendar]]\n[[nowhere]]'
  await say('怎么记下考试')
  await until('点击日期，再点击「新增」。')
  const system = systemOf(sent.at(-1))
  assert.match(system, /从这个页面打开帮助：日历/)
  assert.match(system, /calendar｜日历/)
  assert.match(system, /备份：(从未备份|仅本设备有自动备份)/)
  assert.ok(!system.includes('fake.test'))
  assert.equal(await find('.pages a').count(), 1)
  await find('.pages a').click()
  await find('[data-screen^=calendar]').first().waitFor()
}
async function followUp() {
  await page.goBack()
  await until('点击日期，再点击「新增」。')
  await say('还是不行')
  await page.waitForFunction((n) => document.querySelectorAll('.log .turn').length >= n, 4)
  assert.deepEqual(sent.at(-1).messages.map((m) => m.role), ['system', 'user', 'assistant', 'user'])
}
async function stopIt() {
  answer.text = async () => { await new Promise((done) => setTimeout(done, 3000)); return '太晚了' }
  await say('世界书没有触发')
  await page.getByRole('button', { name: '停止' }).click()
  await page.getByRole('button', { name: '停止' }).waitFor({ state: 'detached' })
  await page.waitForTimeout(100)
  assert.equal(await page.getByText('太晚了').count(), 0)
}
async function failed() {
  answer.status = 401
  await say('世界书没有触发')
  await find('.log [data-faq="worldbook/unused"]').waitFor()
  await find('.pages a').last().waitFor()
  await tab('自检')
  await state('requests', 'bad')
  await row('connection').getByRole('button', { name: '测试' }).click()
  await state('connection', 'bad')
  await page.getByRole('button', { name: '复制检查结果' }).click()
  const report = await page.evaluate(() => navigator.clipboard.readText())
  assert.match(report, /API 401 auth/)
  assert.ok(!/世界书没有触发|"x"/.test(report))
}
async function askAboutChecks() {
  answer.status = 200
  answer.text = '先检查密钥。[[api]]'
  await page.getByRole('button', { name: '询问 AI' }).click()
  await until('先检查密钥。')
  assert.match(systemOf(sent.at(-1)), /API 401 auth/)
  await tab('自检')
  await state('requests', 'ok')
  await row('connection').getByRole('button').click()
  await state('connection', 'ok')
  await page.context().setOffline(true)
  await state('network', 'bad')
  await page.context().setOffline(false)
  await state('network', 'ok')
}
/** 桌面和設置都進得來。 */
async function entrances() {
  await page.goto(`${base}#/settings`)
  await page.getByText('帮助与自检').click()
  await find('[data-screen=settings-help]').waitFor()
  await page.goto(`${base}#/`)
  await page.getByRole('link', { name: '帮助' }).or(page.getByRole('button', { name: '帮助', exact: true })).first().click()
  await find('[data-screen=settings-help]').waitFor()
}
await runSteps([noApi, checkWithoutApi, fromPage, followUp, stopIt, failed, askAboutChecks, entrances], 'help ok')
