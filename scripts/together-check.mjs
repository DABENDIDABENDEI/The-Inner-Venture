// 檢查「一起做事」：角色邀請、接受和拒絕、約定記進日曆、從「⊕」邀角色、聊天上方的小條、玩完後和早安的主動消息、群成員自己聊起來。
// node scripts/together-check.mjs http://localhost:5199/ （用假 API，不需要金鑰）
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'

const { page, sent, answer, find, go, say, systemOf, until, setApi, runSteps } = await openWithFakeApi(process.argv[2] ?? 'http://localhost:5199/')
await page.clock.install({ time: new Date('2027-01-05T14:00:00') })
const card = (title) => find('.log [data-part=invite]').filter({ hasText: title }).last()
const now = (text) => find('[data-part=now-bar]').getByText(text)
/** 最後一次送出的內容，全部接成一段。 */
const last = () => sent.at(-1).messages.map((m) => (typeof m.content === 'string' ? m.content : JSON.stringify(m.content))).join('\n')
const asked = async (part) => {
  for (let i = 0; i < 100 && !sent.some((s) => JSON.stringify(s.messages).includes(part)); i++) await page.waitForTimeout(50)
  assert.ok(sent.some((s) => JSON.stringify(s.messages).includes(part)), `沒有問 AI：${part}`)
}

async function invited() {
  await go('chat/room?id=lin'); await setApi()
  answer.text = '无聊的话来一局？\n<invite>五子棋｜输的人请奶茶</invite>'
  await say('好无聊')
  await card('五子棋').getByText('输的人请奶茶').waitFor()
  assert.equal(await find('.log').getByText('<invite>').count(), 0)
  assert.match(systemOf(sent.at(-1)), /<invite>/)
  assert.match(systemOf(sent.at(-1)), /五子棋、象棋/)
  assert.match(systemOf(sent.at(-1)), /约定｜/)
  // 同一件事還沒回應，就不會再發一次，他也知道已經邀過。
  answer.text = '来不来？\n<invite>五子棋｜输的人请奶茶</invite>'
  await say('等一下')
  await until('来不来？')
  assert.equal(await find('.log [data-part=invite]').count(), 1)
  assert.match(systemOf(sent.at(-1)), /还没回应的：五子棋/)
}
/** 接受就直接開局，不用再選對手。 */
async function accept() {
  answer.text = '你先。'
  await card('五子棋').locator('[data-act=accept]').click()
  await find('[data-screen=games-board]').waitFor()
  await find('[data-part=rival]').getByText('小林').first().waitFor()
  await find('.acts [data-act=resign]').waitFor()
  assert.equal(await find('[data-part=match-setup]').count(), 0)
  await page.evaluate(async () => {
    const { default: repo } = await import('/src/features/games/data/mock.ts')
    await repo.save((await repo.matchOf('gomoku')).id, (m) => { m.moves = [{ to: 112 }, { to: 113 }] })
  })
  await go('chat/room?id=lin')
  await find('.log').getByText('你接受了小林的邀请').waitFor()
  await card('五子棋').getByText('已接受').waitFor()
  await now('五子棋').waitFor()
}
/** 玩完離開，他在聊天裡接著說。 */
async function after() {
  await now('五子棋').click()
  await find('[data-act=resign]').click()
  answer.text = '奶茶我要三分糖。'
  await find('[role=alertdialog]').getByRole('button', { name: '认输' }).click()
  await find('[data-part=match-result]').waitFor()
  await find('[data-back]').click()
  await go('chat/room?id=lin')
  await until('奶茶我要三分糖。')
  await asked('刚刚在小游戏里一起玩完')
  assert.equal(await find('[data-part=now-bar] [data-now="games/open"]').count(), 0)
}
async function decline() {
  answer.text = '一起专注一会儿？\n<invite>一起专注</invite>'
  await say('要写作业了')
  await card('一起专注').waitFor()
  answer.text = '那你先忙。'
  await card('一起专注').locator('[data-act=decline]').click()
  await until('那你先忙。')
  assert.match(last(), /没有接受小林的邀请：一起专注/)
  await card('一起专注').locator('.stamp').waitFor()
}
async function dated() {
  answer.text = '晚上去看电影。\n<invite>约定｜2027-01-05 20:00 看电影</invite>'
  await say('今天做什么')
  await card('看电影').getByText('20:00').waitFor()
  answer.text = '不许迟到。'
  await card('看电影').locator('[data-act=accept]').click()
  await until('不许迟到。')
  await now('20:00 看电影').waitFor()
  answer.text = '该出门了。'
  await page.clock.setSystemTime(new Date('2027-01-05T19:51:00'))
  await page.clock.runFor(25_000)
  await until('该出门了。')
  await asked('约好的事快到时间了')
}
/** 你從「⊕」邀他。 */
async function mine() {
  await find('.composer, form').locator('[aria-label="更多功能"]').first().click()
  await find('[data-source="chat/invite"]').click()
  answer.text = '好啊，听什么？'
  await find('[data-part=sheet]').getByText('一起听歌').click()
  await until('好啊，听什么？')
  assert.match(last(), /邀请你：一起听歌/)
  await card('一起听歌').locator('[data-act=open]').click()
  await find('[data-screen=music-player]').getByText('已开始和小林一起听').waitFor()
}
/** 第二天早上打開，他來說早安；同一天不會再說一次。「×」收起的不再出現。 */
async function morning() {
  await page.clock.setSystemTime(new Date('2027-01-06T10:29:00'))
  await page.evaluate(async () => {
    const { default: repo } = await import('/src/features/chat/data/mock.ts')
    await repo.update('lin', { cues: 'often' })
  })
  answer.text = '起了没。'
  await go('chat/room?id=lin'); await page.reload()
  await find('.log').waitFor()
  await page.clock.runFor(30_000)
  await until('起了没。')
  await asked('新的一天开始了')
  const n = sent.length
  await page.clock.runFor(5 * 60_000)
  assert.equal(sent.filter((s, i) => i >= n && JSON.stringify(s.messages).includes('新的一天开始了')).length, 0)
}
/** 群裡的成員自己聊起來，一天一次。設成被提及才說的群不會。 */
async function lively() {
  await page.evaluate(async () => {
    const { default: repo } = await import('/src/features/chat/data/mock.ts')
    for (const { contact: c } of await repo.listThreads()) if (c.characterId) await repo.update(c.id, { cues: 'off' })
    await repo.update('club', { cues: 'often' })
    await repo.add('club', [{ from: 'me', text: '我先睡了', state: 'read' }])
  })
  answer.text = '他：刚看到一只猫在路口等红灯\n小林：骗人，拍照'
  await page.clock.setSystemTime(new Date('2027-01-07T19:30:00'))
  await go('chat/room?id=club'); await page.reload()
  await find('.log').waitFor()
  await page.clock.runFor(30_000)
  await until('骗人，拍照')
  await asked('里有人想起一件事')
  const n = sent.length
  await page.clock.runFor(5 * 60_000)
  assert.equal(sent.length, n, '同一天不再聊一次')
  await find('.info').click()
  await find('[data-screen=chat-group]').waitFor()
  await find('[data-set=cues]').click()
  await find('[data-part=sheet]').getByText('一天最多一次').waitFor()
  await find('[data-part=sheet] [role=radio]').getByText('关闭').click()
  await find('[data-set=cues]').getByText('关闭').waitFor()
  await find('[data-set=talk]').click()
  await find('[data-part=sheet] [role=radio]').getByText('仅在被提及时发言').click()
  await find('[data-set=cues]').waitFor({ state: 'detached' })
}
await runSteps([invited, accept, after, decline, dated, mine, morning, lively], 'Invites, accepting, declining, dates, my invites, now bar, greetings and group chatter passed')
