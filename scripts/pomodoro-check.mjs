// 番茄鐘的整條路：設定、整輪走完、提早結束、記到日曆、離開和重新開啟後接著走、白噪音、音樂、自己填時長、長休息、自動接著開始、專注計劃、專注記錄。時間用假的，不用真的等。要跑在 dev 伺服器上。分兩半可以同時跑：--part=1、--part=2。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'

const { page, answer, sent, find, go, setApi, runSteps } = await openWithFakeApi(process.argv[2] ?? 'http://localhost:5173/')
const button = (name) => page.getByRole('button', { name, exact: true })
const time = () => find('.disc .time').innerText()
const sheet = find('[data-part=sheet]').last()
/** 選一種白噪音。 */
async function sound(name) {
  await button('声音').click()
  await sheet.getByRole('group', { name: '白噪音' }).getByRole('button', { name, exact: true }).click()
  await sheet.getByRole('button', { name: '关闭' }).first().click()
}
const status = (text) => find('.disc .mode').getByText(text).waitFor()
const toast = (text) => find('[data-part=toast]').getByText(text).last().waitFor()

async function options() {
  await go('pomodoro/home')
  await status('未开始 · 第 1 轮')
  assert.equal(await time(), '25:00')
  await button('专注设置').click()
  await page.getByLabel('专注内容').fill('画画')
  await find('[data-of=focus]').getByRole('button', { name: '45', exact: true }).click()
  await find('[data-of=rest]').getByRole('button', { name: '10', exact: true }).click()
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
  await sound('雨声')
  await find('.disc').getByText('雨声').waitFor()
  assert.equal(await page.evaluate(() => window.started), 0)
  await button('开始').click()
  await page.waitForFunction(() => window.started === 1)
  await button('暂停').click()
  await sound('关闭')
}
/** 選了歌單：馬上開始放，暫停計時就停，繼續時從停下來的地方接著放。 */
async function music() {
  await page.evaluate(async () => {
    const rate = 8000, n = rate * 60, v = new DataView(new ArrayBuffer(44 + n))
    const put = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
    put(0, 'RIFF'); v.setUint32(4, 36 + n, true); put(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
    v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); put(36, 'data'); v.setUint32(40, n, true)
    new Uint8Array(v.buffer).fill(128, 44)
    const { loadRepo } = await import('/src/core/feature/index.ts')
    await (await loadRepo('music')).addFile(new File([v.buffer], '水底.wav', { type: 'audio/wav' }))
  })
  // 現在是休息，結束它才回到專注。
  await button('结束并记录').click()
  await status('未开始')
  const now = (state) => find(`[data-part=now-song][data-state=${state}]`)
  await button('声音').click()
  await find('[data-list=files]').click()
  await now('on').getByText('水底').waitFor()
  await sheet.getByRole('button', { name: '关闭' }).first().click()
  await find('.disc .noise').getByText('水底').waitFor()
  await button('开始').click()
  await status('专注中')
  await page.clock.runFor(2000)
  await button('暂停').click()
  await find('.disc .noise').waitFor({ state: 'detached' })
  await button('继续').click()
  await find('.disc .noise').getByText('水底').waitFor()
  await button('暂停').click()
  await button('声音').click()
  await find('[data-list=files][aria-checked=true]').waitFor()
  await now('off').waitFor()
  await sheet.getByRole('radio', { name: '不播放' }).click()
  await sheet.getByRole('button', { name: '关闭' }).first().click()
}
/** 從日曆的計劃開始；自己填分鐘；走完自動接著休息，兩輪後休息久一點；做完直接打勾。 */
async function plan() {
  await page.evaluate(async () => {
    const { loadRepo } = await import('/src/core/feature/index.ts'); const d = new Date(); const two = (n) => String(n).padStart(2, '0')
    await (await loadRepo('calendar')).saveTask('me', { date: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, name: '背单词', time: '19:30', end: '21:00' })
  })
  await go('calendar/day')
  await page.getByRole('link', { name: '专注：背单词' }).click()
  await find('[data-part=focus-plan]').getByText('19:30–21:00').waitFor()
  await find('.disc .task').getByText('背单词').waitFor()
  await button('重新计时').click()
  await button('专注设置').click()
  await find('[data-plan][aria-pressed=true]').getByText('背单词').waitFor()
  await page.getByLabel('专注时长', { exact: true }).fill('3')
  await button('减少休息时长').click()
  await page.getByRole('switch', { name: '长休息' }).click()
  await button('减少长休息间隔').click(); await button('减少长休息间隔').click()
  await page.getByRole('switch', { name: '自动开始下一段' }).click()
  await button('保存').click()
  assert.equal(await time(), '03:00')
  await button('开始').click()
  await page.clock.runFor(180_500)
  await status('休息中')
  assert.match(await time(), /^0[45]:/)
  await find('[data-part=focus-plan]').getByText('已专注 3 分钟').waitFor()
  await page.clock.runFor(300_500)
  await status('专注中')
  await page.clock.runFor(180_500)
  await status('休息中')
  assert.match(await time(), /^1[45]:/, '兩輪後休息久一點')
  await button('结束并记录').click()
  await page.getByRole('checkbox', { name: '标为完成：背单词' }).click()
  await page.getByRole('checkbox', { name: '标为未完成：背单词' }).waitFor()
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
const part = process.argv.find((a) => a.startsWith('--part='))?.slice(7)
const HALVES = { 1: [options, wholeRound, early, calendar, reopened, history], 2: [noise, music, talk, plan] }
await runSteps(part === '2' ? [options, ...HALVES[2]] : part === '1' ? HALVES[1] : [...HALVES[1], ...HALVES[2]], 'Settings, whole rounds, early finish, calendar, reopening, white noise, music, talk, plans and history passed')
