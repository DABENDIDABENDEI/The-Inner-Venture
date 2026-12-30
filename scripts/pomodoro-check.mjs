// 番茄鐘的整條路：設定、整輪走完、提早結束、記到日曆、離開和重新開啟後接著走、白噪音、專注記錄。時間用假的，不用真的等。要跑在 dev 伺服器上。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'

const { page, answer, sent, find, go, setApi, runSteps } = await openWithFakeApi(process.argv[2] ?? 'http://localhost:5173/')
const button = (name) => page.getByRole('button', { name, exact: true })
const time = () => find('.disc .time').innerText()
const status = (text) => find('.disc .mode').getByText(text).waitFor()
const toast = (text) => find('[data-part=toast]').getByText(text).last().waitFor()

async function options() {
  await go('pomodoro/home')
  await status('未开始 · 第 1 轮')
  assert.equal(await time(), '25:00')
  await button('专注设置').click()
  await page.getByLabel('专注内容').fill('画画')
  await button('45').click()
  await button('10').click()
  await button('保存').click()
  await find('.disc .task').getByText('画画').waitFor()
  assert.equal(await time(), '45:00')
}
async function wholeRound() {
  await button('开始').click()
  await status('专注中 · 第 1 轮')
  // 在別的畫面走完也會記。
  await go('notes/home')
  await page.clock.runFor(45 * 60_000 + 500)
  await toast('已完成 45 分钟专注')
  await go('pomodoro/home')
  await status('准备休息')
  assert.equal(await time(), '10:00')
  await find('.bar').getByText('45m').waitFor()
  await button('开始').click()
  await page.clock.runFor(600_500)
  await status('未开始 · 第 2 轮')
}
async function early() {
  await button('开始').click()
  await page.clock.runFor(20_000)
  await button('结束并记录').click()
  await toast('不足 1 分钟')
  await button('开始').click()
  await page.clock.runFor(7 * 60_000 + 5000)
  await button('暂停').click()
  await status('已暂停')
  await button('结束并记录').click()
  await toast('已记录 7 分钟')
  await find('.bar').getByText('52m').waitFor()
  await status('未开始 · 第 2 轮')
}
async function calendar() {
  await go('calendar/day')
  await page.getByRole('tab', { name: '已完成' }).or(button('已完成')).first().click()
  const row = find('[data-part=list-row]').filter({ hasText: '画画' })
  await row.getByText('专注 52 分钟').waitFor()
  assert.equal(await row.count(), 1)
  assert.equal(await row.getAttribute('data-state'), 'done')
}
/** 重新載入後接著走；關掉的時候走完的，開啟時就算完成。 */
async function reopened() {
  await go('pomodoro/home')
  await button('开始').click()
  await page.clock.runFor(60_000)
  await page.reload()
  await status('专注中')
  assert.match(await time(), /^4[0-4]:/, "接著走，不是從 45 分重來")
  await page.clock.setSystemTime(Date.now() + 40 * 86_400_000)
  await page.reload()
  await status('准备休息')
}
async function noise() {
  await go('pomodoro/home')
  await page.evaluate(() => { window.started = 0; const old = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { window.started++; return old.apply(this, a) } })
  await button('白噪音').click()
  await find('.disc').getByText('雨声').waitFor()
  assert.equal(await page.evaluate(() => window.started), 0)
  await button('开始').click()
  await page.waitForFunction(() => window.started === 1)
  await button('暂停').click()
  await button('白噪音').click()
}
async function talk() {
  await setApi()
  await go('pomodoro/home')
  answer.text = '专心'
  await page.getByRole('button', { name: /^聊天，/ }).click()
  await find('.panel input').fill('好累')
  await find('.panel [type=submit]').click()
  await find('.panel').getByText('专心', { exact: true }).waitFor()
  assert.match(JSON.stringify(sent.at(-1)), /在做「画画」/)
  await page.reload()
  await page.getByRole('button', { name: /^聊天，/ }).click()
  await find('.panel').getByText('专心', { exact: true }).waitFor()
  await button('关闭聊天').click()
}
async function history() {
  await go('pomodoro/history')
  const rows = find('[data-part=list-row]')
  await rows.first().waitFor()
  assert.equal(await rows.count(), 3)
  await rows.filter({ hasText: '提前结束' }).click()
  await button('确定').click()
  await page.waitForFunction(() => document.querySelectorAll('[data-part=list-row]').length === 2)
}

await page.clock.install()
await runSteps([options, wholeRound, early, calendar, reopened, noise, talk, history], 'Settings, whole rounds, early finish, calendar, reopening, white noise, talk and history passed')
