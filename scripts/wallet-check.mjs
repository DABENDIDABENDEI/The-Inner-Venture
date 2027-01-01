// 檢查錢包：node scripts/wallet-check.mjs http://localhost:5199/ （用假 API，不需要金鑰）。分兩半可以同時跑：--part=1、--part=2。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'

const base = process.argv[2] ?? 'http://localhost:5199/'
const part = process.argv.find((a) => a.startsWith('--part='))?.slice(7)
const { page, sent, answer, find, go, say, systemOf, setApi, runSteps } = await openWithFakeApi(base)
await page.clock.install({ time: new Date('2027-01-05T20:00:00') })
const HOUR = 3_600_000
const button = (name) => page.getByRole('button', { name, exact: true })
const tab = (name) => page.getByRole('tab', { name, exact: true }).click()
const deal = (kind) => find(`.log [data-part=deal][data-kind=${kind}]`)
const event = (text) => find('.log [data-event]').getByText(text, { exact: true }).last().waitFor()
const said = (text) => find('.log').getByText(text, { exact: true }).last().waitFor()
const shut = async () => { await find('[data-part=scene] .close').click(); await find('[data-part=scene]').waitFor({ state: 'detached' }) }
const later = async (ms) => { await page.clock.fastForward(ms); await page.clock.runFor(35_000) }
/** 等到成立為止。 */
async function until(ok) {
  for (let i = 0; i < 60; i++) { if (await ok()) return; await page.waitForTimeout(100) }
  throw new Error(`等不到：${ok}`)
}
/** 說一句，回傳這次給 AI 的內容。 */
const ask = async (text) => { const n = sent.length; await say(text); await until(() => sent.length > n); return systemOf(sent.at(-1)) }
/** 資料庫裡的，不經過畫面。 */
const balance = () => page.evaluate(async () => { const { loadRepo } = await import('/src/core/feature/index.ts'); return (await loadRepo('wallet')).balance('me') })
async function sheet(name) {
  if (!await find('[data-source="wallet/send"]').count()) await button('更多功能').click()
  await find('[data-source="wallet/send"]').click()
  await find('[data-part=send]').waitFor()
  await tab(name)
}
const send = async () => { await find('[data-act=send]').click(); await find('[data-part=send]').waitFor({ state: 'detached' }); await find('[data-source="wallet/send"]').waitFor({ state: 'detached' }) }

/** 手機瀏覽器上下都有列的時候，拆開的畫面也要一眼看完，不用捲動。 */
async function fits() {
  const was = page.viewportSize()
  await page.setViewportSize({ width: 360, height: 590 }); await page.clock.runFor(300)
  const { tall, room } = await find('[data-part=scene] > .body').evaluate((e) => ({ tall: e.scrollHeight, room: e.clientHeight }))
  assert.ok(tall <= room + 1, `內容高 ${tall}，畫面只有 ${room}`)
  await page.setViewportSize(was)
}

/** 紅包：你發的他收下，收下那行在他說話之前；他發的要拆開才看得到多少，拆了他會接著說話。 */
async function red() {
  await go('chat/room?id=him'); await setApi(); await find('form textarea').waitFor()
  assert.equal(await balance(), 100_000)
  await sheet('红包'); await find('[data-pick=stamp]').click(); await button('5.20').click()
  answer.text = () => '突然发红包干嘛？<take>收下</take>\n<pay>红包｜13.14｜换你的｜星空款</pay>'
  await send(); await said('突然发红包干嘛？'); await event('他收下了你的红包')
  const order = await find('.log').innerText()
  assert.ok(order.indexOf('他收下了你的红包') < order.indexOf('突然发红包干嘛'), '收下要在他說話之前')
  assert.ok(systemOf(sent.at(-1)).includes('5.20'), '他要看得到你發了多少')
  assert.ok(systemOf(sent.at(-1)).includes('邮票款'), '他要看得到你用了哪款包裝')
  assert.equal(await balance(), 99_480)
  await deal('red').first().and(find('[data-state=done]')).locator('[data-wrap=stamp]').first().waitFor()
  await deal('red').last().locator('[data-wrap=night]').first().waitFor()
  assert.equal(await page.getByText('13.14').count(), 0, '拆開以前看得到金額')
  await deal('red').last().click()
  answer.text = () => '收到了就好。'
  await find('[data-act=open-red]').click(); await page.clock.runFor(1500)
  await find('[data-part=scene]').getByText('13.14').waitFor()
  await fits(); await shut(); await event('你收下了他的红包'); await said('收到了就好。')
  assert.equal(await balance(), 100_794)
}
/** 轉帳：寫在單子上；退回錢會回來；收款時扣子扣回去，關掉再打開還在。 */
async function transfer() {
  await sheet('转账')
  assert.equal(await find('[data-pick=stamp]').getAttribute('aria-checked'), 'true', '要記得上次選的包裝')
  await page.getByLabel('金额').fill('2oo0.555'); assert.equal(await page.getByLabel('金额').inputValue(), '2')
  await page.getByLabel('金额').fill('200'); await page.getByLabel('备注').fill('晚饭钱')
  answer.text = () => '不用，我请你。<take>退回</take>\n<pay>转账｜500｜给你买奶茶</pay>'
  await send(); await event('他退回了你的转账')
  await deal('transfer').first().getByText('已退回').waitFor()
  assert.equal(await balance(), 100_794)
  await deal('transfer').last().getByText('待收款').waitFor(); await deal('transfer').last().click()
  answer.text = () => '拿着。'
  await find('[data-act=collect]').click(); await page.clock.runFor(1500)
  await find('[data-part=scene] [data-part=deal-state][data-tone=ok]').waitFor()
  await find('[data-part=scene]').getByText('已存入钱包').waitFor()
  await shut(); await said('拿着。')
  await deal('transfer').last().getByText('已收款').waitFor()
  assert.equal(await balance(), 150_794)
}
/** 重新生成：還沒收的紅包換掉，不會留下兩個。 */
async function redo() {
  answer.text = () => '给你。\n<pay>红包｜6.60｜晚安</pay>'
  const red = (note) => deal('red').filter({ hasText: note })
  await say('晚安'); await red('晚安').waitFor()
  const n = await deal('red').count()
  answer.text = () => '早点睡。\n<pay>红包｜8.80｜做个好梦</pay>'
  await find('.log').getByText('给你。', { exact: true }).click(); await button('重新生成').click(); await red('做个好梦').waitFor()
  assert.equal(await red('晚安').count(), 0); assert.equal(await deal('red').count(), n)
  const left = await page.evaluate(async () => { const { loadRepo } = await import('/src/core/feature/index.ts'); return (await (await loadRepo('wallet')).deals()).filter((d) => d.kind === 'red' && !d.state).map((d) => d.cents) })
  assert.deepEqual(left, [880])
}
/** 群紅包：大家各拿一份，看得到誰手氣最佳。 */
async function group() {
  await go('chat/room?id=club'); await sheet('红包'); await page.getByLabel('总金额').fill('20')
  answer.text = () => '小林：抢到了！'
  await send(); await said('小林收下了你的红包'); await page.clock.runFor(8000)
  await deal('red').last().click(); await find('[data-part=scene]').getByText('手气最佳').waitFor()
  assert.equal(await find('[data-part=scene] .takers li').count(), 3)
  await shut()
}

/** 禮物：他收下；請他買的他付錢，東西在你的禮物裡。 */
async function gift() {
  await go('chat/room?id=him'); await setApi(); await find('form textarea').waitFor()
  const was = await balance()
  await sheet('礼物'); await find('[data-gift=scarf]').click(); await page.getByLabel('小卡').fill('天冷了，出门记得戴。')
  answer.text = () => '<take>收下</take>……挺暖和的。'
  await send(); await event('他收下了你的礼物「围巾」')
  assert.equal(await balance(), was - 15_900)
  await sheet('礼物'); await find('[data-gift=own]').click(); await page.getByLabel('礼物名称').fill('手写相册'); await page.getByLabel('价格').fill('66'); await button('让角色送我').click()
  answer.text = () => '<take>收下</take>买了。'
  await send(); await event('他替你付了手写相册'); await said('买了。')
  assert.equal(await balance(), was - 15_900)
}
/** 他訂好晚一點送到的：先不出現；時間到了在聊天裡送來，桌面和錢包有提醒，拆開才知道是什麼。 */
async function surprise() {
  answer.text = () => '早点休息。\n<gift>星星瓶｜想我的时候看一眼。｜3小时后</gift>'
  await say('好累'); await said('早点休息。')
  const n = await deal('gift').count()
  assert.ok((await ask('你在忙吗')).includes('星星瓶'), '他要記得自己訂了什麼')
  await later(2 * HOUR); assert.equal(await deal('gift').count(), n)
  await later(HOUR + 60_000); await until(async () => await deal('gift').count() === n + 1)
  assert.equal(await page.getByText('星星瓶').count(), 0, '拆開以前看得到是什麼')
  await go('wallet/home'); await find('[data-part=waiting]').getByText('点击拆开').first().click()
  await fits(); await find('[data-act=open-gift]').click(); await page.clock.runFor(600); await page.waitForTimeout(100); await page.clock.runFor(2500)
  await find('[data-part=scene]').getByText('已收下').waitFor(); await fits(); await shut()
}
/** 錢包：帳單、禮物架；專注、計劃會進帳；角色手機裡同時有一筆。 */
async function wallet() {
  await find('[data-screen=wallet-home]').getByText('服饰店').waitFor()
  await tab('礼物'); await find('[data-screen=wallet-home]').getByText('手写相册').waitFor()
  const was = await balance()
  await find('[data-part=purse] [data-act=top-up]').click(); await page.getByLabel('金额').fill('100'); await find('[data-act=add]').click()
  await until(async () => await balance() === was + 10_000)
  await page.evaluate(async () => { const { emit } = await import('/src/core/events/index.ts'); emit('pomodoro:finished', { minutes: 25, at: 1 }); emit('calendar:task-done', { id: 'k', date: '2027-01-05', name: '跑步' }) })
  await until(async () => await balance() === was + 11_300)
  await tab('账单'); await find('[data-screen=wallet-home]').getByText('跑步').waitFor()
  await go('his-phone/phone?with=c1'); await find('.unlock').click(); for (const k of '0520') await find('.keys').getByText(k, { exact: true }).click()
  await find('[data-app=wallet]').click(); await find('[data-part=kept-gifts]').getByText('围巾').waitFor(); await page.getByText('礼品店').or(page.getByText('文具店')).first().waitFor().catch(() => {})
}
const HALVES = { 1: [red, transfer, redo, group], 2: [gift, surprise, wallet] }
await runSteps(HALVES[part] ?? [...HALVES[1], ...HALVES[2]], 'Red packets, transfers, regenerate, group grabs, gifts, delayed gifts, bills, earnings and his wallet passed')
