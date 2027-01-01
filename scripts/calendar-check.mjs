// 日曆和經期的整條路：重複的計劃、到時間提醒和補上錯過的、農曆和節日、流量和症狀、經期提醒、角色在聊天和短信裡幫你改（一樣的不會改第二次）。時間用假的。要跑在 dev 伺服器上。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'

const { page, answer, sent, find, go, say, systemOf, until, setApi, runSteps } = await openWithFakeApi(process.argv[2] ?? 'http://localhost:5173/')
const button = (name) => page.getByRole('button', { name, exact: true })
const toast = (text) => find('[data-part=toast]').getByText(text).last().waitFor()
const sheet = find('[data-part=sheet]').last()
const group = (name) => sheet.getByRole('group', { name, exact: true })
const day = (n) => find(`[data-part=mood-cell][aria-label^="12 月 ${n} 日"]`)
const task = (name) => find('[data-part=list-row]').filter({ hasText: name })

await page.clock.install({ time: new Date(2026, 11, 22, 8, 30) })

async function festivals() {
  await go('calendar/home')
  await find('.meta').getByText('农历十一月十四 · 冬至', { exact: true }).waitFor()
  await day(25).click()
  await find('.meta').getByText('农历十一月十七 · 圣诞节', { exact: true }).waitFor()
  assert.equal(await find('[data-part=mood-cell] .festival').count(), 4)
}
async function repeating() {
  await go('calendar/day?date=2026-12-22')
  await button('新增计划').first().click()
  await page.getByLabel('名称').fill('吃药')
  await page.getByLabel('开始时间').fill('09:00')
  await group('重复').getByRole('button', { name: '每天' }).click()
  await page.getByLabel('开始日期').waitFor()
  await group('提醒').getByRole('button', { name: '提前 10 分钟' }).click()
  await button('保存').click()
  await task('吃药').getByText('每天').waitFor()
  await page.getByRole('checkbox', { name: '标为完成：吃药' }).click()
  await find('[data-folder=done]').getByText('吃药').waitFor()
  await find('.sum').getByText('今日已完成 1，未完成 0').waitFor()
  // 別天還沒做完；只刪掉其中一天。
  await go('calendar/day?date=2026-12-24')
  await button('编辑：吃药').click()
  assert.equal(await page.getByLabel('开始日期').inputValue(), '2026-12-22')
  await button('删除').click()
  await button('仅删除这一天').click()
  await page.getByText('暂无计划').waitFor()
  await go('calendar/day?date=2026-12-23')
  await task('吃药').waitFor()
}
async function reminders() {
  await button('新增计划').first().click()
  await page.getByLabel('名称').fill('看电影')
  await page.getByLabel('开始时间').fill('19:30')
  await page.getByLabel('结束时间').fill('21:00')
  await sheet.getByText('共 1 小时 30 分钟').waitFor()
  await group('提醒').getByRole('button', { name: '准时' }).click()
  await button('保存').click()
  await task('看电影').getByText('19:30–21:00').waitFor()
  // 今天的已經做完，不提醒；明天早上才提醒。
  await go('notes/home')
  await page.clock.runFor(60 * 60_000)
  assert.equal(await find('[data-part=toast]').getByText('吃药').count(), 0)
  await page.clock.pauseAt(new Date(2026, 11, 23, 8, 49, 30))
  // 提示只留兩秒多，一小步一小步走才看得到。
  for (let i = 0; i < 12 && !await find('[data-part=toast]').count(); i++) { await page.clock.runFor(5000); await page.waitForTimeout(100) }
  await toast('计划提醒：今天 09:00 吃药')
  // 晚上沒打開：下次打開時補上。
  await page.route('**/away', (route) => route.fulfill({ contentType: 'text/html', body: '' }))
  await page.goto(new URL('/away', page.url()).href)
  await page.clock.pauseAt(new Date(2026, 11, 23, 22, 0))
  await go('sms/home')
  await toast('错过的计划：今天 19:30 看电影')
  await page.getByText('错过的计划：今天 19:30 看电影').first().waitFor()
  await page.reload()
  await page.clock.runFor(60_000)
  await go('sms/thread?id=notice-calendar')
  const texts = page.getByText('错过的计划：今天 19:30 看电影', { exact: true })
  await texts.first().waitFor()
  assert.equal(await texts.count(), 1)
}
async function body() {
  await go('calendar/home')
  await day(1).click()
  await button('标记为经期').click()
  await toast('已标记 12/1–12/5')
  await button('记录症状').click()
  await group('流量').getByRole('button', { name: '多' }).click()
  await group('痛经').getByRole('button', { name: '明显' }).click()
  for (const x of ['腰酸', '疲倦']) await group('症状').getByRole('button', { name: x }).click()
  await button('保存').click()
  await find('[data-part=day-body]').getByText('流量多 · 痛经明显 · 腰酸、疲倦').waitFor()
  // 不是經期的日子沒有流量。
  await day(23).click()
  await button('记录症状').click()
  await group('痛经').waitFor()
  assert.equal(await group('流量').count(), 0)
  await group('症状').getByRole('button', { name: '腰酸' }).click()
  await button('保存').click()
  await find('[data-part=day-body]').getByText('腰酸').waitFor()
  await button('下次经期 12/29').click()
  await sheet.getByText('腰酸 2 天').waitFor()
  await group('提醒').getByRole('button', { name: '提前 3 天' }).click()
  await sheet.getByText('当天早上 9 点提醒').waitFor()
  await page.clock.pauseAt(new Date(2026, 11, 26, 8, 59, 50))
  await page.clock.runFor(21_000)
  await toast('预计 3 天后来月经')
}
const did = () => find('[data-role=system]').allInnerTexts()
/** 角色在聊天裡幫你記；看得到已經記過的，再寫一樣的也不會改第二次。 */
async function helped() {
  await setApi()
  await go('chat/room?id=him')
  const written = '<date>2026-12-31 20:00 一起跨年（准时提醒）\n完成：吃药</date><cycle>开始 2026-12-26\n痛经轻微 头痛</cycle><feel>疲惫</feel>'
  answer.text = `好，都帮你记了。\n${written}`
  await say('昨晚来月经了，头痛')
  await until('好，都帮你记了。')
  const first = systemOf(sent.at(-1))
  assert.match(first, /<cycle>…<\/cycle> 帮.+记经期[\s\S]+已经记了：上次是 2026-12-01 到 2026-12-05；预计下次 2026-12-29（3 天后）/)
  assert.match(first, /<date>[\s\S]+日历上已经有：[\s\S]*- 2026-12-26 09:00 吃药（每天）/)
  const note = find('[data-role=system]').filter({ hasText: '更新了日历' })
  await note.waitFor()
  assert.match(await note.innerText(), /更新了日历：新增 12\/31 20:00 一起跨年、完成 12\/26 09:00 吃药；记录了经期：12\/26 开始、12\/26 痛经轻微，头痛；记录了心情：疲惫/)
  answer.text = `说过啦。\n${written}`
  await say('帮我记了吗')
  await until('说过啦。')
  const second = systemOf(sent.at(-1))
  assert.match(second, /最近已经做过，都生效了[\s\S]+- 2026\/12\/26 09:00 更新了日历：新增 12\/31 20:00 一起跨年/)
  assert.match(second, /- 2026-12-31 20:00 一起跨年/)
  assert.match(second, /这次从 2026-12-26 开始，今天是第 1 天.+今天的身体状况已经记了：痛经轻微，头痛/)
  assert.equal((await did()).filter((x) => x.includes('更新了日历')).length, 1)
  assert.equal(await page.getByText('说过啦。').count(), 1)
  await go('calendar/day?date=2026-12-31')
  await task('一起跨年').getByText(/由.+新增/).waitFor()
  assert.equal(await task('一起跨年').count(), 1)
}
/** 短信裡也能改；關掉以後就不知道，也不能改。 */
async function bySms() {
  await go('sms/thread?id=c1')
  answer.text = '好，改好了。\n<date>改：跨年 → 2026-12-31 21:00</date>\n<post>不该发出去</post>'
  await find('form textarea').fill('跨年改九点')
  await find('form [type=submit]').click()
  await find('.log').getByText('好，改好了。', { exact: true }).waitFor()
  await find('[data-role=system]').getByText('更新了日历：改为 12/31 21:00 一起跨年').waitFor()
  assert.doesNotMatch(systemOf(sent.at(-1)), /<post>|<status>/)
  assert.match(systemOf(sent.at(-1)), /<date>…<\/date>/)
  await go('chat/settings?id=him')
  for (const [open, link] of [['actions', 'calendar/cycle'], ['knows', 'calendar/period']]) {
    await find(`[data-open=${open}]`).click()
    await find(`[data-link="${link}"]`).click()
    await page.keyboard.press('Escape')
    await page.locator('[data-part=sheet]').waitFor({ state: 'detached' })
  }
  await go('chat/room?id=him')
  answer.text = '嗯。<cycle>取消 2026-12-26</cycle>'
  await say('在吗')
  await until('嗯。')
  assert.doesNotMatch(systemOf(sent.at(-1)), /经期|月经|痛经/)
  await go('calendar/home')
  await find('[data-part=day-body]').getByText('痛经轻微 · 头痛').waitFor()
}
/** 完成計劃後角色來留一句：同一件不會說第二次；可以回覆，聊天時他也知道；一次完成兩件只問一次；關掉就不留。 */
async function remarks() {
  const plan = (name) => page.evaluate(async (x) => { const { loadRepo } = await import('/src/core/feature/index.ts'); await (await loadRepo('calendar')).saveTask('me', { date: '2026-12-26', name: x }) }, name)
  const check = (name) => page.getByRole('checkbox', { name: new RegExp(`标为(未)?完成：${name}`) }).click()
  const talk = (name) => task(name).locator('[data-act=talk]')
  await plan('画画'); await plan('遛狗'); await plan('洗碗')
  await go('calendar/day?date=2026-12-26')
  answer.text = '画完啦，给我看看。'
  let before = sent.length
  await check('画画')
  await page.clock.runFor(6000)
  await talk('画画').getByText('1').waitFor()
  assert.equal(sent.length, before + 1)
  assert.match(sent.at(-1).messages.at(-1).content, /完成了计划「画画」/)
  await task('画画').locator('[data-act=said]').getByText('画完啦，给我看看。').waitFor()
  // 飛過去的那一份要收乾淨，不然會疊在清單上。
  await page.waitForFunction(() => !document.querySelector('.ghost, [data-ticking]'))
  // 取消再打勾，不會再說一次。
  await check('画画'); await check('画画')
  await page.clock.runFor(6000)
  assert.equal(sent.length, before + 1)
  await talk('画画').click()
  await sheet.getByText('画完啦，给我看看。').waitFor()
  answer.text = '那我等着。'
  await sheet.locator('textarea').fill('晚点拍给你')
  await sheet.locator('[type=submit]').click()
  await sheet.getByText('那我等着。').waitFor()
  assert.match(sent.at(-1).messages.at(-1).content, /晚点拍给你/)
  await page.keyboard.press('Escape')
  await talk('画画').getByText('3').waitFor()
  await task('画画').locator('[data-act=said]').waitFor({ state: 'detached' })
  // 兩件一起做完：一次請求，各留一句。離開了就跳橫幅。
  answer.text = '1. 狗开心吗\n2. 手擦干'
  before = sent.length
  await check('遛狗'); await check('洗碗')
  await go('calendar/home')
  await page.clock.runFor(6000)
  await find('[data-part=message-banner]').filter({ hasText: '在「遛狗」留言：狗开心吗' }).waitFor()
  assert.equal(sent.length, before + 1)
  await go('calendar/day?date=2026-12-26')
  await talk('洗碗').click()
  await sheet.getByText('手擦干').waitFor()
  await page.keyboard.press('Escape')
  // 聊天時知道下面說過什麼。
  await go('chat/room?id=him')
  answer.text = '看到了。'
  await say('照片发你了')
  await until('看到了。')
  assert.match(systemOf(sent.at(-1)), /「画画」下面的留言：.*晚点拍给你.*那我等着。/)
  await go('calendar/day?date=2026-12-26')
  await button('更多').click()
  await find('[data-menu=cheer]').click()
  await page.getByRole('radio', { name: '关闭' }).click()
  await plan('浇花')
  before = sent.length
  await check('浇花')
  await page.clock.runFor(6000)
  assert.equal(sent.length, before)
}
async function city() {
  await page.route('https://geocoding-api.open-meteo.com/**', (route) => route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' }))
  await page.route('https://api.open-meteo.com/**', (route) => route.abort())
  await go('chat/room?id=him')
  answer.text = '高雄热吗<city>高雄</city>'
  await say('我搬到高雄了')
  await find('[data-role=system]').getByText('更改了天气城市：高雄').waitFor()
  answer.text = '知道。<city>高雄市</city>'
  await say('对')
  await until('知道。')
  assert.match(systemOf(sent.at(-1)), /<city>[\s\S]+现在是高雄/)
  assert.equal((await did()).filter((x) => x.includes('更改了天气城市')).length, 1)
}

await runSteps([festivals, repeating, reminders, body, helped, bySms, remarks, city], 'Festivals, repeating plans, reminders, missed reminders, symptoms, period reminder, and characters updating the calendar and city once in chat and SMS, and remarks on finished plans passed')
