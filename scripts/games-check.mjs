// 下棋的整條路：開局、輪流下、說話（浮動窗、紅點）、暫停、存檔、悔棋、離開再回來、下完、認輸；聊天裡邀下棋、沒下完的提醒。用假的 API，要跑在 dev 伺服器上。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'

const { page, sent, answer, find, go, say, systemOf, setApi, runSteps } = await openWithFakeApi(process.argv[2] ?? 'http://localhost:5173/')
const pieces = () => find('.board .piece:not(.ghost)')
const count = (n) => page.waitForFunction((x) => document.querySelectorAll('.board .piece:not(.ghost)').length === x, n)
const targets = (n) => page.waitForFunction((x) => document.querySelectorAll('.target').length === x, n)
const myTurn = () => find('[data-part=rival]').getByText('轮到你').waitFor()
/** 收著的時候看剛說的那句，打開了就看對話。 */
const talk = (text) => find('[data-part=talk-float]').getByText(text, { exact: true }).filter({ visible: true }).first().waitFor()
const toast = (text) => find('[data-part=toast]').getByText(text).first().waitFor()
const asked = async (part) => {
  for (let i = 0; i < 60 && !sent.some((s) => JSON.stringify(s.messages).includes(part)); i++) await page.waitForTimeout(50)
  assert.ok(sent.some((s) => JSON.stringify(s.messages).includes(part)), `沒有問 AI：${part}`)
}
const warnings = []
page.on('console', (m) => { if (m.type() === 'warning' && m.text().includes('[games]')) warnings.push(m.text()) })

async function tap(game, cell) {
  const at = await page.evaluate(async ([g, c]) => {
    const { RULES } = await import('/src/features/games/logic/boards/index.ts')
    const { w, h, spots } = RULES[g].layout
    const flip = !!document.querySelector('.art[data-flip]')
    const box = document.querySelector('.board').getBoundingClientRect()
    const [x, y] = [spots[c].x / w, spots[c].y / h]
    return [box.left + (flip ? 1 - x : x) * box.width, box.top + (flip ? 1 - y : y) * box.height]
  }, [game, cell])
  await page.mouse.click(...at)
}
/** 直接擺好一局走到一半的棋。 */
async function arrange(game, moves, more = {}) {
  await page.evaluate(async ([g, list, extra]) => {
    const { default: repo } = await import('/src/features/games/data/mock.ts')
    const m = await repo.matchOf(g)
    await repo.save(m.id, (row) => { Object.assign(row, { moves: list.map((x) => (typeof x === 'number' ? { to: x } : { from: x[0], to: x[1] })) }, extra) })
  }, [game, moves, more])
  await page.reload()
  await find('.board').waitFor()
}
async function start() {
  await find('[data-act=start]').click()
  await find('[data-part=match-setup]').waitFor({ state: 'detached' })
  await find('[data-act=resign]').waitFor()
}

async function ready() {
  await go('games/home')
  await setApi()
  await find('[data-game]').first().waitFor()
  assert.equal(await find('[data-game]').count(), 8)
}
async function opening() {
  answer.text = async () => { await new Promise((done) => { setTimeout(done, 900) }); return '你先下吧' }
  await go('games/board?game=gomoku')
  await start()
  const place = () => page.evaluate(() => JSON.stringify(document.querySelector('.board').getBoundingClientRect()))
  await count(0)
  await page.waitForTimeout(300)
  const before = await place()
  await asked('刚摆好棋盘，准备下五子棋')
  await talk('你先下吧')
  assert.equal(await place(), before)
  await tap('gomoku', 112)
  await count(2)
  await myTurn()
}
async function talking() {
  answer.text = '不让'
  await find('[data-part=talk-float] .dot').getByText('1').waitFor()
  await find('[data-act=talk]').click()
  await talk('你先下吧')
  await say('让我一下嘛')
  await asked('一边下一边对你说：「让我一下嘛」')
  await talk('不让')
  answer.status = 500
  await say('真的不让')
  await toast('未收到回复，请重试')
  answer.status = 200
  await find('[data-act=fold]').click()
  assert.equal(await find('[data-part=talk-float] .dot').count(), 0, '看過了就沒有紅點')
  // 拖到左邊，重新打開還在左邊。
  const at = await find('[data-act=talk]').boundingBox()
  await page.mouse.move(at.x + 10, at.y + 20); await page.mouse.down(); await page.mouse.move(at.x - 120, at.y - 80, { steps: 4 }); await page.mouse.move(30, at.y - 80); await page.mouse.up()
  await find('[data-part=talk-float][data-side=left]:not([data-open])').waitFor()
  await page.reload()
  await find('[data-part=talk-float][data-side=left]').waitFor()
}
/** 暫停：棋盤蓋住、對手不走；開新的一局後，舊的那局在存檔裡，可以換回去。 */
async function pausing() {
  await count(2)
  await find('[data-act=pause]').click()
  await find('[data-part=pause]').getByText('第 2 手，进度已保存').waitFor()
  await find('[data-part=rival]').getByText('已暂停').waitFor()
  await find('[data-act=resume]').click()
  await find('[data-part=pause]').waitFor({ state: 'detached' })
  await tap('gomoku', 97)
  await find('[data-act=pause]').click()
  await page.waitForTimeout(1500)
  await count(3)
  await find('[data-act=resume]').click()
  await count(4)
  await find('[data-act=new]').click()
  await find('[data-part=match-setup]').getByText('保留在「存档」中').waitFor()
  await start()
  await count(0)
  await find('[data-act=saves]').click()
  const saves = find('[data-part=saves] li')
  await saves.nth(1).waitFor()
  assert.equal(await saves.count(), 2)
  await saves.filter({ hasText: '第 4 手' }).locator('.go').click()
  await count(4)
  await go('games/home')
  await find('[data-game=gomoku]').getByText('存档 2').waitFor()
  await go('games/board?game=gomoku')
  await count(4)
  await find('[data-act=saves]').click()
  await saves.filter({ hasText: '第 0 手' }).locator('.drop').click()
  await find('[role=alertdialog] [data-role=danger]').click()
  await page.waitForFunction(() => document.querySelectorAll('[data-part=saves] li').length === 1)
  await page.keyboard.press('Escape')
}
async function moment() {
  answer.text = '这样啊'
  await arrange('gomoku', [112, 5, 113, 35, 30, 200, 60, 220], { spoke: 1, spokeAt: 0 })
  await tap('gomoku', 114)
  await asked('刚连成了三个子')
  await talk('这样啊')
}
async function winning() {
  answer.text = '再来'
  await arrange('gomoku', [112, 5, 113, 35, 114, 200, 115, 220])
  await tap('gomoku', 116)
  await find('[data-part=match-result]').getByText('你赢了').waitFor()
  assert.equal(await find('.piece[data-won]').count(), 5)
  await asked('下完了：连成五子')
  await talk('再来')
  await go('games/home')
  await find('[data-game=gomoku]').getByText('1 胜 0 负 0 和').waitFor()
}
async function second() {
  await go('games/board?game=gomoku')
  await find('[data-act=again]').click()
  await page.getByRole('group', { name: '先手' }).getByRole('button', { name: '对方' }).click()
  await start()
  await count(1)
  await myTurn()
  assert.equal(await find('[data-act=undo]').isDisabled(), true)
  await tap('gomoku', 0)
  await count(3)
  await myTurn()
  await find('[data-act=undo]').click()
  await count(1)
  await tap('gomoku', 14)
  await count(3)
  await myTurn()
  await go('games/home')
  await find('[data-game=gomoku]').getByText('轮到你').waitFor()
  await page.reload()
  await find('[data-game=gomoku]').click()
  await count(3)
}
async function resigning() {
  await find('[data-act=resign]').click()
  await find('[role=alertdialog] [data-role=danger]').click()
  await find('[data-part=match-result]').getByText('你输了').waitFor()
  await go('games/home')
  await find('[data-game=gomoku]').getByText('1 胜 1 负 0 和').waitFor()
}
async function xiangqi() {
  await go('games/board?game=xiangqi')
  await page.getByRole('group', { name: '先手' }).getByRole('button', { name: '我', exact: true }).click()
  await start()
  await count(32)
  await tap('xiangqi', 82)
  await targets(2)
  await tap('xiangqi', 40)
  await targets(0)
  // 用鍵盤走：把中間的兵往前推一格。
  await tap('xiangqi', 58)
  await find('.board').focus()
  await page.keyboard.press('ArrowUp')
  await tap('xiangqi', 49)
  await page.waitForFunction(() => document.querySelector('.piece[data-cell="49"]'))
  await myTurn()
  await go('games/home')
  await find('[data-game=xiangqi]').getByText('轮到你').waitFor()
}
async function invited() {
  await go('chat/room?id=him')
  answer.text = '来一局？\n<invite>象棋</invite>'
  await say('在干嘛')
  await find('.log [data-part=invite]').getByText('象棋', { exact: true }).waitFor()
  const body = sent.at(-1)
  assert.match(systemOf(body), /最近一起玩的小游戏/)
  assert.match(systemOf(body), /五子棋：认输/)
  assert.match(systemOf(body), /象棋：还没结束/)
  assert.match(systemOf(body), /<invite>/)
}
async function reminded() {
  await page.evaluate(async () => {
    const { default: repo } = await import('/src/features/games/data/mock.ts')
    const m = await repo.matchOf('xiangqi')
    await repo.save(m.id, (row) => { row.at = Date.now() - 2 * 86400000 })
  })
  await page.reload()
  await toast('还没下完，轮到你了')
  await go('sms/thread?id=notice-games')
  await find('[data-act=open-app]').click()
  await find('[data-screen=games-hub]').waitFor()
  await page.reload()
  await page.waitForTimeout(4600)
  assert.equal(await find('[data-part=toast]').count(), 0)
}
async function byApi() {
  const picks = (body) => JSON.stringify(body.messages.at(-1).content)
  answer.text = (body) => (picks(body).includes('<move>') ? '<move>2</move>\n看我的' : '开始吧')
  await go('games/board?game=xiangqi')
  await find('[data-act=new]').click()
  await page.getByRole('group', { name: '走棋方式' }).getByRole('button', { name: 'API' }).click()
  assert.equal(await page.getByRole('group', { name: '难度' }).count(), 0)
  await start()
  await talk('开始吧')
  await tap('xiangqi', 64)
  await tap('xiangqi', 67)
  await talk('看我的')
  await myTurn()
  const asking = sent.map(picks).findLast((s) => s.includes('<move>'))
  for (const part of ['你下的是黑方', '刚走了 炮 B8→E8', '黑车 黑马 黑象', '1. ', '会被吃']) assert.ok(asking.includes(part), `提示词没有：${part}`)
  answer.text = '<move>999</move>'
  await tap('xiangqi', 82)
  await tap('xiangqi', 65)
  await toast('走法无效，此步由内置电脑走')
  await myTurn()
  answer.status = 500
  await tap('xiangqi', 81)
  await tap('xiangqi', 82)
  await toast('未回复，此步由内置电脑走')
  await myTurn()
  answer.status = 200
  answer.text = '好'
  await find('[data-act=undo]').click()
  await go('games/home')
}
async function noWorker() {
  assert.deepEqual(warnings.filter((w) => w.includes('worker')), [])
  await page.addInitScript(() => { window.Worker = class { constructor() { throw new Error('no worker') } } })
  await go('games/board?game=jungle')
  await page.reload()
  await page.getByRole('group', { name: '走棋方式' }).getByRole('button', { name: '内置电脑' }).click()
  await start()
  await tap('jungle', 48)
  await tap('jungle', 41)
  await page.waitForFunction(() => document.querySelector('.piece[data-cell="41"]'))
  await myTurn()
  assert.equal(await pieces().count(), 16)
  assert.ok(warnings.some((w) => w.includes('worker')))
}
await runSteps([ready, opening, talking, pausing, moment, winning, second, resigning, xiangqi, invited, reminded, byApi, noWorker], 'Opening, turns, talk, pause, saves, undo, leaving, winning, resigning, chat invites, reminders, moves by API and no-worker play passed')
