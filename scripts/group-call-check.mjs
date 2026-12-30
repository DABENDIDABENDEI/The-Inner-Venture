// 群語音通話的整條路：打給整個群（陸續接起、有人沒接、每人不同聲音）、說話和打字、有人先走、順手做事、掛斷後的記錄和之後的記憶、全部沒接、成員打來、沒設定 API。要跑在 dev 伺服器上。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'
import { fakeVoice } from './fake-voice.mjs'

const base = process.argv[2] ?? 'http://localhost:5173/'
const { page, sent, answer, find, go, say, systemOf, until, setApi, runSteps } = await openWithFakeApi(base)
await page.addInitScript(fakeVoice)
const button = (name) => page.getByRole('button', { name, exact: true })
const script = (...list) => { answer.text = () => list.shift() ?? '他：嗯' }
const phase = (name) => find(`[data-screen=chat-call][data-phase=${name}]`).waitFor()
const room = () => find('[data-screen=chat-room] .log').waitFor()
const idle = () => find('.typing').waitFor({ state: 'detached' })
const talked = () => sent.at(-1).messages.filter((m) => m.role !== 'system').map((m) => m.content).join('\n')
const heard = async (text) => (await page.waitForFunction((x) => window.__spoken.find((s) => s.text === x), text)).jsonValue()
const seat = (state) => find(`.seats [data-state=${state}]`)
const listening = () => page.waitForFunction(() => window.__listening)

async function noApi() {
  // 沒設定 API 也打得通，由兩位成員各說一句。
  await go('chat/call?id=club&dial=1')
  await phase('talking')
  await heard('喂？大家都在吗？')
  await seat('here').nth(1).waitFor()
  await find('[data-act=hangup]').click()
  await room()
  await find('.log [data-call=done]').last().waitFor()
}
async function dialAll() {
  await setApi()
  await go('chat/room?id=club')
  script('他：喂？怎么突然打来。\n小林：来了来了，等我把电视关小声。', '小林：周六我可以。\n他：那就下午两点吧。<date>2027-01-02 14:00 读书会</date>\n小林：我先挂了，锅要糊了。\n<leave>小林</leave>', '他：那先这样，早点睡。\n<hangup/>')
  await find('form .more').click()
  await find('[data-source=call]').click()
  await phase('dialing')
  await seat('waiting').first().waitFor()
  await phase('talking')
  const [him, lin] = [await heard('喂？怎么突然打来。'), await heard('来了来了，等我把电视关小声。')]
  assert.notEqual(him.pitch, lin.pitch)
  await find('.captions').getByText('小林', { exact: true }).waitFor()
  assert.match(systemOf(sent.at(-1)), /正在群里一起讲语音电话[\s\S]*还没接/)
  await listening()
  await seat('waiting').waitFor({ state: 'detached' })
  await page.evaluate(() => window.__hear('周六读书会几点'))
  await heard('我先挂了，锅要糊了。')
  assert.match(talked(), /\n（小猫在群里打的语音电话接通了[\s\S]*小林：来了来了[\s\S]*小猫：周六读书会几点/)
  await seat('left').getByText('小林').waitFor()
  await find('[data-part=call-did]').getByText(/读书会/).waitFor()
  await button('打字').click()
  await find('.write input').fill('那我挂啦')
  await find('.write input').press('Enter')
  await heard('那先这样，早点睡。')
  assert.match(systemOf(sent.at(-1)), /小林没有在电话里/)
  await phase('over')
  await room()
  const note = find('.log [data-call=done]').last()
  await note.getByText(/人$/).waitFor()
  await note.click()
  await page.getByRole('dialog').getByText('周六我可以。').waitFor()
  await page.getByRole('dialog').getByText('小林').first().waitFor()
  await page.keyboard.press('Escape')
  script('小林：锅救回来了')
  await say('打完了')
  await until('锅救回来了')
  assert.match(talked(), /在群里打了语音电话[\s\S]*小林：周六我可以。/)
  await idle()
}
async function someMiss() {
  script('他：在。\n<leave>小林：在上课，晚点打给你</leave>')
  await go('chat/call?id=club&dial=1')
  await heard('在。')
  await seat('away').getByText('未接听').waitFor()
  await find('[data-act=hangup]').click()
  await room()
  await until('在上课，晚点打给你')
  // 沒有人接。
  script('<leave>他</leave>\n<leave>小林：现在不方便</leave>\n<leave>暹罗</leave>')
  await go('chat/call?id=club&dial=1')
  await page.getByText('无人接听').first().waitFor()
  await room()
  await until('现在不方便')
  await find('.log [data-call=declined]').waitFor()
}
async function memberCalls() {
  await page.evaluate(() => { window.__spoken = [] })
  script('小林：等我\n<call>喂，都在吗？</call>', '他：在。', '小林：好吧')
  await say('打给我们嘛')
  const card = find('[data-part=call-host] [role=alertdialog]')
  await card.waitFor()
  await card.getByText('小林发起了语音通话').waitFor()
  const count = sent.length
  await button('接听').click()
  await phase('talking')
  await heard('喂，都在吗？')
  assert.equal(sent.length, count)
  await listening()
  await page.evaluate(() => window.__hear('在的'))
  await heard('在。')
  assert.match(talked(), /小林在群里打了语音电话，小猫接起来了/)
  await find('[data-act=hangup]').click()
  await room()
}

await runSteps([noApi, dialAll, someMiss, memberCalls], 'group call: all passed')
