// 短信的整條路：對話裡拉黑 → 角色改發短信 → 回覆、解除；拉黑號碼、更新和其他功能的通知、刪角色卡。用假的 API，時間用撥的。要跑在 dev 伺服器上。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'

const { page, sent, answer, find, go, say, systemOf, until, setApi, runSteps } = await openWithFakeApi(process.argv[2] ?? 'http://localhost:5173/')
const noon = new Date()
noon.setHours(12, 0, 0, 0)
await page.clock.install({ time: noon })
const toast = (text) => find('[data-part=toast]').getByText(text).waitFor()
const row = (id) => find(`[data-thread=${id}]`)
const unread = (id) => row(id).locator('.badge')
const info = () => page.getByRole('button', { name: '短信设置' }).click()
const sure = () => find('[role=alertdialog] [data-role=danger]').click()
const texts = () => find('.log [data-message]').allInnerTexts()

async function ready() {
  await go('sms/home')
  await setApi()
}
async function news() {
  await page.clock.fastForward(3000)
  await toast('baby机发来短信：本次更新')
  await row('notice-app').click()
  await find('.log [data-message]').waitFor()
  assert.equal(await find('form textarea').count(), 0)
  await go('sms/home')
  await row('notice-app').waitFor()
  assert.equal(await unread('notice-app').count(), 0)
  await page.reload()
  await page.clock.fastForward(3000)
  await row('notice-app').click()
  await find('.log [data-message]').waitFor()
  assert.equal(await find('.log [data-message]').count(), 1)
}
/** 選人、傳短信、收到回覆：帶著人設和聊天記錄，沒有聊天才有的操作。 */
async function reply() {
  await go('sms/home')
  await page.getByRole('button', { name: '写新短信', exact: true }).click()
  await find('[aria-modal=true] [data-person=c1]').click()
  answer.text = '他：刚下班。\n你呢'
  await say('在干嘛')
  await until('刚下班。')
  await until('你呢')
  const asked = systemOf(sent.at(-1))
  assert.match(asked, /手机短信/)
  assert.match(asked, /安静、细心/)
  assert.match(asked, /今晚要不要一起听歌/)
  assert.doesNotMatch(asked, /<status>|<sms>/)
  assert.equal(sent.at(-1).messages.filter((m) => m.role === 'user').at(-1).content, '在干嘛')
  await page.reload()
  await until('你呢')
}
/** 點頭像換身分：首頁、收件人抽屜和送給角色的都跟著換，聊天的不變；也能恢復。 */
async function persona() {
  await go('sms/home')
  const me = find('[data-screen=sms-home] [data-role=me]')
  await me.click()
  await page.getByRole('radio', { name: '画画的我' }).click()
  await toast('短信身份已切换为「画画的我」')
  await find('.who .name').getByText('画画的我').waitFor()
  await page.getByRole('button', { name: '写新短信', exact: true }).click()
  await find('[data-act=from]').getByText('画画的我').waitFor()
  await find('[aria-modal=true] [data-person=c1]').click()
  await say('猜我是谁')
  await page.waitForTimeout(600)
  assert.match(systemOf(sent.at(-1)), /画画的我/)
  await go('chat/settings?id=him')
  await find('[data-role=me]').first().waitFor()
  assert.match(await find('[data-role=me]').first().innerText(), /波斯小猫猫/)
  await go('sms/home')
  await me.click()
  await find('[data-act=follow]').click()
  await find('.who .name').getByText('波斯小猫猫').waitFor()
  await find('[aria-modal=true]').waitFor({ state: 'detached' })
}
/** 在對話裡拉黑：他馬上改發短信，之後最多連續三次。 */
async function shut() {
  const before = sent.length
  await go('chat/settings?id=him')
  answer.text = '你把我拉黑了。\n我哪里惹到你了'
  await find('[data-act=block]').click()
  await sure()
  await toast('他发来短信：你把我拉黑了。')
  assert.match(systemOf(sent.at(-1)), /在聊天软件里把你拉黑了，你在那边发不了消息/)
  await go('chat/room?id=him')
  await page.getByText('已拉黑，无法发送消息').waitFor()
  assert.equal(await find('form textarea').count(), 0)
  await go('chat/home')
  await page.getByText('[已拉黑]').waitFor()
  await go('sms/home')
  await unread('c1').getByText('2').waitFor()
  assert.equal(sent.length, before + 1)
  for (const text of ['第二次', '第三次', '第四次']) {
    answer.text = text
    await page.clock.fastForward(3 * 3_600_000 + 60_000)
    if (text !== '第四次') await row('c1').getByText(text).waitFor()
  }
  await page.waitForTimeout(500)
  assert.equal(sent.length, before + 3)
}
async function redo() {
  await row('c1').click()
  await until('第三次')
  await until('已在对话中拉黑')
  answer.text = '换一句'
  await find('.log [data-message]').last().click()
  await find('[data-action=again]').click()
  await until('换一句')
  assert.ok(!(await texts()).includes('第三次'))
  answer.status = 401
  await say('别发了')
  await until('API 密钥无效或没有权限')
  Object.assign(answer, { status: 200, text: '好。' })
  await find('.notice button').click()
  await until('好。')
}
/** 解除以後回到對話：知道剛才被拉黑、短信說過什麼，也能從對話發短信。 */
async function back() {
  await info()
  await find('[data-act=open-chat]').click()
  await until('已在对话中解除拉黑')
  await go('chat/room?id=him')
  answer.text = '<sms>晚点给你看个东西</sms>终于。'
  await say('放你出来了')
  await until('终于。')
  await find('.log').getByText('发了短信').waitFor()
  const asked = systemOf(sent.at(-1))
  assert.match(asked, /把你的聊天账号拉黑过/)
  assert.match(asked, /最近的手机短信：[\s\S]*别发了/)
  await go('sms/home')
  await row('c1').getByText('晚点给你看个东西').waitFor()
  await unread('c1').getByText('1').waitFor()
}
/** 拉黑號碼：發來的攔下，不提醒也不算未讀。 */
async function number() {
  await row('c1').click()
  await until('晚点给你看个东西')
  await info()
  answer.text = '连号码都拉黑？\n行'
  await find('[data-act=block]').click()
  await sure()
  await until('连号码都拉黑？')
  await find('[data-part=blocked-bar]').waitFor()
  await go('sms/home')
  await find('.list, .panel').first().waitFor()
  assert.equal(await row('c1').count(), 0)
  await page.getByRole('tab', { name: '已拉黑' }).click()
  await row('c1').getByText('（2 条短信被拦下）').waitFor()
  await page.getByRole('button', { name: '解除拉黑' }).click()
  await row('c1').waitFor({ state: 'detached' })
  await page.getByRole('tab', { name: '全部' }).click()
  await row('c1').getByText('行').waitFor()
}
async function notices() {
  await page.evaluate(async () => (await import('/src/core/events/index.ts')).emit('notice:new', { from: 'games', text: '轮到你了' }))
  await toast('小游戏发来短信：轮到你了')
  await row('notice-games').getByText('轮到你了').waitFor()
  await row('notice-games').click()
  await info()
  await find('[data-act=clear]').click()
  await sure()
  await row('c1').waitFor()
  assert.equal(await row('notice-games').count(), 0)
}
async function gone() {
  await go('character/edit?id=c1')
  await page.getByRole('button', { name: '删除角色卡' }).click()
  await page.getByRole('button', { name: '同时删除 1 段对话和短信' }).click()
  await page.waitForTimeout(300)
  await go('sms/home')
  await row('c2').waitFor()
  assert.equal(await row('c1').count(), 0)
}
await runSteps([ready, news, reply, persona, shut, redo, back, number, notices, gone], 'Update notices, replies, switching personas, texts after a chat block, regenerate, unblock, blocked number, app notices and card removal passed')
