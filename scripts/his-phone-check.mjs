// 角色手機的整條路：打開時自己產生內容、沒看過的有圓點、角色設的密碼、隔一陣子接著更新而且不重複、聊天時角色自己寫、清空、失敗和沒設定 API。時間用假的。要跑在 dev 伺服器上。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'

const { page, answer, sent, find, go, say, systemOf, until, setApi, runSteps } = await openWithFakeApi(process.argv[2] ?? 'http://localhost:5173/')
const DAY = 24 * 3_600_000
const button = (name) => page.getByRole('button', { name, exact: true })
const status = (kind) => find(`[data-part=phone-status][data-kind=${kind}]`)
const asked = () => sent.filter((b) => JSON.stringify(b).includes('photos：'))
const type = async (code) => { for (const n of code) await find('.keys').getByText(n, { exact: true }).click() }
const unlock = async (code) => { await find('.unlock').click(); if (code) await type(code) }
const enter = async (app) => {
  await find(`[data-app=${app}]`).click()
  await find(`[data-screen=his-phone-${app}]`).locator('.memo, .shot, .chat, [data-part=list-row], [data-part=empty]').first().waitFor()
}
const leave = async () => { await find('[data-back]').click(); await find('[data-screen=his-phone]').waitFor() }
const visit = async (who) => { await go(`his-phone/home?with=${who}`); await page.reload(); await find('.unlock').waitFor() }

const FIRST = {
  lock: { code: '0412', hint: '第一次一起看海的日子' },
  memos: [{ title: '周五前', body: '交报告\n还小说', at: '2026-12-28 09:10' }],
  photos: [{ what: '窗边打瞌睡的猫', note: '又占我位置', at: '2026-12-27 15:00' }, { what: '便利店的热牛奶', at: '2026-12-26 23:20' }],
  web: [{ kind: 'search', text: '猫为什么喜欢纸箱', at: '2026-12-27 15:05' }, { kind: 'page', text: '周末看海路线', at: '2026-12-28 12:00' }],
  chats: [{ name: '阿棠', at: '2026-12-28 18:30', lines: [{ me: false, text: '今晚加班吗' }, { me: true, text: '不加，要早点回去' }] }],
}
const NEXT = {
  memos: [{ title: '周五前', body: '交报告（好了）\n还小说' }, { title: '周五前', body: '交报告\n还小说' }],
  photos: [{ what: '窗边打瞌睡的猫' }, { what: '雨后的路口' }],
  web: [{ kind: 'search', text: '猫为什么喜欢纸箱？' }],
  chats: [{ name: '阿棠', lines: [{ me: true, text: '不加，要早点回去' }, { me: false, text: '你最近下班都很准时' }] }],
}

await page.clock.install({ time: new Date(2026, 11, 29, 20, 0) })

async function withoutApi() {
  await visit('c2')
  await unlock()
  await status('setup').getByRole('link', { name: '设置 API' }).waitFor()
  await enter('album')
  await page.getByText('暂无内容').waitFor()
}
async function madeOnOpen() {
  await setApi()
  let release
  const hold = new Promise((r) => { release = r })
  answer.text = async () => { await hold; return `好的\n${JSON.stringify(FIRST)}` }
  await visit('c2')
  await unlock()
  await status('busy').waitFor()
  release()
  await status('done').getByText('更新于 20:00').waitFor()
  assert.equal(asked().length, 1)
  const task = asked()[0].messages.at(-1).content
  for (const part of ['2026-12-22 20:00', '2026-12-29 20:00', '不要写和']) assert.ok(task.includes(part), part)
  assert.equal(await find('.app .new').count(), 4)
}
async function contents() {
  await enter('memo')
  await page.getByText('周五前').click()
  await page.getByText('还小说').waitFor()
  await leave()
  assert.equal(await find('.app .new').count(), 3)
  await enter('album')
  assert.equal(await find('.shot').count(), 2)
  await page.getByRole('button', { name: '又占我位置' }).click()
  await find('[data-part=dialog]').getByText('窗边打瞌睡的猫').waitFor()
  await button('下一张').click()
  await find('[data-part=dialog]').getByText('便利店的热牛奶').waitFor()
  await button('关闭').click()
  await leave()
  await enter('browser')
  assert.deepEqual(await find('[data-part=list-row] .text').allInnerTexts(), ['周末看海路线', '猫为什么喜欢纸箱'])
  await leave()
  await enter('chats')
  await page.getByRole('button', { name: /阿棠/ }).click()
  await page.getByText('今晚加班吗', { exact: true }).waitFor()
  await leave()
  assert.equal(await find('.app .new').count(), 0)
}
async function passcode() {
  await button('锁定').click()
  await find('.unlock').click()
  await page.getByText('第一次一起看海的日子').waitFor()
  for (const wrong of ['1111', '2222', '3333']) {
    assert.equal(await button('查看密码').count(), 0)
    await type(wrong)
    await page.getByText('密码错误').waitFor()
  }
  await button('查看密码').click()
  await page.getByText('密码：0412').waitFor()
  await type('0412')
  await find('[data-app=memo]').waitFor()
}
async function nextDay() {
  // 一天內再打開不會更新。
  assert.equal(asked().length, 1)
  await page.clock.setSystemTime(new Date(2026, 11, 29, 20, 0).getTime() + DAY + 60_000)
  answer.text = JSON.stringify(NEXT)
  await visit('c2')
  await unlock('0412')
  await status('done').getByText('更新于 20:01').waitFor()
  assert.equal(asked().length, 2)
  const task = asked()[1].messages.at(-1).content
  for (const part of ['2026-12-29 20:00', '周五前', '窗边打瞌睡的猫（又占我位置）', '猫为什么喜欢纸箱', '阿棠「今晚加班吗」', '锁屏密码：0412']) assert.ok(task.includes(part), part)
  assert.equal(await find('.app .new').count(), 3)
  await enter('memo')
  assert.equal(await find('.memo').count(), 1)
  await leave()
  await enter('album')
  assert.equal(await find('.shot').count(), 2 + 1)
  await leave()
  await enter('browser')
  assert.equal(await find('[data-part=list-row] .text').count(), 2)
  await leave()
  await enter('chats')
  await page.getByRole('button', { name: /阿棠/ }).click()
  assert.equal(await page.getByText('不加，要早点回去', { exact: true }).count(), 1)
  await page.locator('.log').getByText('你最近下班都很准时', { exact: true }).waitFor()
}
async function inChat() {
  await go('chat/room?with=c2')
  answer.text = '好，记下了\n<memo>答应的事\n周末去看海</memo>\n<passcode>0101\n新的一年</passcode>'
  await say('周末去看海好不好')
  await until('好，记下了')
  await find('.log').getByText('更新了备忘录；更改了手机密码').waitFor()
  assert.match(systemOf(sent.at(-1)), /你的手机里有这些[\s\S]*周五前[\s\S]*雨后的路口[\s\S]*锁屏密码：0412/)
  // 再寫一次一樣的：什麼都沒改，不顯示。
  answer.text = '说好了喔\n<memo>答应的事\n周末去看海！</memo>\n<passcode>0101\n新的一年</passcode>'
  await say('一言为定')
  await until('说好了喔')
  await page.waitForTimeout(300)
  assert.equal(await find('.log').getByText('更新了备忘录').count(), 1)
  const system = systemOf(sent.at(-1))
  assert.match(system, /答应的事：周末去看海/)
  assert.match(system, /更新了备忘录；更改了手机密码/)
  // 傳給他的照片也在他的相簿。
  answer.text = '收到了'
  await find('form input[type=file]').first().setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: await page.screenshot() })
  await until('收到了')
  await visit('c2')
  await unlock('0101')
  await find('[data-app=memo] .new').waitFor()
  await enter('album')
  await button('你发送的照片').waitFor()
}
async function settings() {
  await leave()
  await button('更多').click()
  await page.getByRole('group', { name: '自动更新' }).getByRole('button', { name: '关闭' }).click()
  await page.waitForTimeout(200)
  await page.clock.setSystemTime(new Date(2027, 0, 5, 10, 0))
  const before = asked().length
  await visit('c2')
  await unlock('0101')
  await page.waitForTimeout(500)
  assert.equal(asked().length, before)
  // 失敗了可以重試。
  answer.status = 401
  await button('更多').click()
  await button('更新内容').click()
  await status('failed').getByText('API 密钥无效或没有权限').waitFor()
  answer.status = 200
  answer.text = JSON.stringify({ memos: [{ title: '新年', body: '少熬夜' }] })
  await button('重试').click()
  await status('done').getByText('更新于 10:00').waitFor()
  // 鎖著時更新，用提示說。
  await button('锁定').click()
  await button('更多').click()
  await button('更新内容').click()
  await find('[data-part=toast]').getByText('已更新内容').waitFor()
  await unlock('0101')
  // 清空：內容和密碼都沒有了，和你的聊天還在。
  await button('更多').click()
  await button('清空手机内容').click()
  await button('清空').click()
  await status('none').waitFor()
  await enter('memo')
  await page.getByText('暂无内容').waitFor()
  await leave()
  await enter('chats')
  assert.equal(await find('.chat').count(), 1)
  await leave()
  await button('锁定').click()
  await unlock()
  await find('[data-app=memo]').waitFor()
}

await runSteps([withoutApi, madeOnOpen, contents, passcode, nextDay, inChat, settings], '角色手機：全部通過')
