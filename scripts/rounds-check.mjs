// 猜詞、你畫我猜、二十問、真心話的整條路：不用 API 的猜詞、角色出提示、畫圖給他猜、猜他畫的、兩種方向的二十問、輪流說真心話。用假的 API，要跑在 dev 伺服器上。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'

const { page, sent, answer, find, go, say, setApi, runSteps } = await openWithFakeApi(process.argv[2] ?? 'http://localhost:5173/')
const talk = (text) => find('.talk').getByText(text, { exact: true }).last().waitFor()
const act = (id) => find(`[data-act=${id}]`).click()
const pick = (text) => find('[data-part=round-setup]').getByRole('button', { name: text, exact: true }).click()
const result = (text) => find('[data-part=round-result]').getByText(text).first().waitFor()
const tasks = () => sent.map((s) => { const c = s.messages.at(-1).content; return typeof c === 'string' ? c : c.map((x) => x.text ?? '').join('') })
/** 目前這一局（和答案）。 */
const now = (game) => page.evaluate(async (g) => {
  const [{ default: repo }, { wordAt }] = await Promise.all([import('/src/features/games/data/mock.ts'), import('/src/features/games/logic/words.ts')])
  const r = await repo.roundOf(g)
  return { ...r, answer: wordAt(r.word)?.answer }
}, game)
const calm = () => page.waitForFunction(() => !document.querySelector('.talk [data-part=typing], .rival [data-busy]'))
async function open(game, ...choices) {
  await go(`games/${game}`)
  await find('.rival').waitFor()
  // 沒玩過的會自己打開。
  await page.waitForTimeout(350)
  if (!await find('[data-part=round-setup]').count()) await act('new')
  for (const c of choices) await pick(c)
  await act('start')
  await find('[data-part=round-setup]').waitFor({ state: 'detached' })
}

async function withoutApi() {
  await go('games/home')
  await find('[data-game]').first().waitFor()
  assert.equal(await find('[data-game]').count(), 8)
  await open('guess')
  await calm()
  const r = await now('guess')
  assert.equal(r.used, 1)
  await say('不可能的答案')
  await talk('不对')
  await act('hint')
  await page.waitForFunction(() => document.querySelectorAll('.talk [data-from=them]').length === 3)
  await page.reload()
  await find('.talk [data-from=them]').first().waitFor()
  assert.equal(await find('.talk [data-from=them]').count(), 3)
  await say(r.answer)
  await result('你赢了')
  await result(`答案：${r.answer}`)
  assert.equal(sent.length, 0)
  // 沒有 API 時，其他遊戲說明原因，不能開始。
  await go('games/twenty')
  await find('[data-part=round-setup]').getByText('需要设置 API 才能玩').waitFor()
  assert.ok(await find('[data-act=start]').isDisabled())
}
async function clues() {
  await setApi()
  answer.text = '提示一'
  await open('guess', '角色出提示')
  await talk('提示一')
  const r = await now('guess')
  assert.ok(tasks().at(-1).includes(`答案是「${r.answer}」`))
  answer.text = '不是哦\n提示二'
  await say('乱猜')
  await talk('提示二')
  assert.ok(tasks().at(-1).includes('猜「乱猜」'))
  // 沒回覆：說一聲，可以再按一次。
  answer.status = 500
  await act('hint')
  await find('[data-part=toast]').getByText('未收到回复').first().waitFor()
  answer.status = 200
  answer.text = '真可惜'
  await act('give-up')
  await result('你输了')
  await talk('真可惜')
}
async function drawing() {
  answer.text = '<guess>不是这个</guess>\n嗯……'
  await open('draw', '我')
  const { answer: word } = await now('draw')
  await find('[data-part=draw-word]').getByText(word).waitFor()
  const box = await find('[data-part=draw-pad]').boundingBox()
  const stroke = async (a, b) => {
    await page.mouse.move(box.x + box.width * a[0], box.y + box.height * a[1])
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * b[0], box.y + box.height * b[1], { steps: 6 })
    await page.mouse.up()
  }
  await stroke([0.2, 0.2], [0.8, 0.2])
  await find('[data-pen=red]').first().click()
  await stroke([0.2, 0.8], [0.8, 0.8])
  await page.waitForFunction(() => document.querySelectorAll('[data-part=draw-pad] path').length === 2)
  await act('undo')
  await page.waitForFunction(() => document.querySelectorAll('[data-part=draw-pad] path').length === 1)
  await stroke([0.3, 0.3], [0.3, 0.9])
  const before = sent.length
  await act('show')
  await talk('不是这个')
  const last = sent[before].messages.at(-1).content
  assert.ok(JSON.stringify(last).includes('data:image/png;base64'), '沒有附上圖')
  await talk('不对')
  // 離開再回來，圖還在。
  await page.reload()
  await page.waitForFunction(() => document.querySelectorAll('[data-part=draw-pad] path').length === 2)
  answer.text = '<blind/>'
  await act('show')
  await find('[data-part=toast]').getByText('当前模型无法查看图片').first().waitFor()
  answer.text = (body) => (JSON.stringify(body.messages.at(-1)).includes('结束了') ? '我厉害吧' : `<guess>${word}</guess>`)
  await act('show')
  await result('你赢了')
  await talk('我厉害吧')
}
async function theirDrawing() {
  answer.text = '<draw>\ncircle ink 50,50 30\nline red 20,20 80,80\n</draw>\n画好了'
  await open('draw', '对方')
  await talk('画好了')
  await page.waitForFunction(() => document.querySelectorAll('[data-part=draw-pad] path').length === 2)
  answer.text = '<draw>\ncircle ink 50,50 30\nline red 20,20 80,80\ndot 10,10\n</draw>'
  await act('redraw')
  await page.waitForFunction(() => document.querySelectorAll('[data-part=draw-pad] path').length === 3)
  await say('乱猜')
  await talk('不对')
  answer.text = '猜对啦'
  await say((await now('draw')).answer)
  await result('你赢了')
  await talk('猜对啦')
}
async function asking() {
  answer.text = '<answer>是</answer>\n接着问'
  await open('twenty', '对方')
  await say('它是活的吗')
  await talk('是')
  await talk('接着问')
  await find('.rival').getByText('已问 1 / 20 题').waitFor()
  answer.status = 500
  await say('它会动吗')
  await page.waitForFunction(() => document.querySelector('form textarea').value === '它会动吗')
  answer.status = 200
  await find('[data-part=segment]').getByText('猜答案').click()
  await say('乱猜')
  await talk('不对')
  await find('.rival').getByText('已问 2 / 20 题').waitFor()
  answer.text = '好快'
  await say((await now('twenty')).answer)
  await result('你赢了')
  await talk('好快')
}
async function asked() {
  answer.text = '<ask>它能吃吗？</ask>'
  await open('twenty', '我')
  await act('ready')
  await talk('它能吃吗？')
  answer.text = '<guess>西瓜</guess>'
  await act('yes')
  await talk('是西瓜吗？')
  assert.ok(tasks().at(-1).includes('1. 它能吃吗？ 是'))
  await page.reload()
  await find('[data-act=wrong]').waitFor()
  answer.text = '哈哈'
  await act('right')
  await result('你输了')
  await result('答案：西瓜')
}
async function truth() {
  answer.text = '<ask>你最怕什么？</ask>'
  await open('truth', '我', '角色出题')
  await talk('你最怕什么？')
  answer.text = '我也怕黑'
  await say('怕黑')
  await talk('我也怕黑')
  assert.ok(tasks().at(-1).includes('题目是「你最怕什么？」'))
  // 輪到對方：可以自己想一題。
  await find('[data-part=truth-idea]').waitFor()
  answer.text = '昨天\n<ask>换你说</ask>'
  await say('你上次哭是什么时候')
  await talk('昨天')
  await talk('换你说')
  await act('skip')
  await find('[data-part=truth-idea]').waitFor()
  await act('stop')
  await result('一共回答了 2 题')
}
/** 聊天時記得你們玩過什麼。 */
async function remembered() {
  const text = await page.evaluate(async () => {
    const { chat } = await import('/src/features/games/chat.ts')
    const { default: repo } = await import('/src/features/games/data/mock.ts')
    const { characterId } = await repo.roundOf('truth')
    return chat.knows[0].build({ characterId, userName: '我' })
  })
  for (const part of ['真心话', '怕黑', '你最怕什么？', '答案是「西瓜」']) assert.ok(text.includes(part), `少了 ${part}：${text}`)
  await go('games/home')
  await find('[data-game=truth]').getByText('回答 2 题').waitFor()
  await find('[data-game=guess]').getByText('猜出 1 题').waitFor()
}

await runSteps([withoutApi, clues, drawing, theirDrawing, asking, asked, truth, remembered], 'Guess, draw, twenty and truth: no-API play, clues, drawing both ways, questions both ways, retries, leaving and chat memory passed')
