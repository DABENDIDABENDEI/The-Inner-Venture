// 群聊的整條路：建群後成員先打招呼、名字和頭像、拍一拍、@ 提及、只被叫到才說、禁言、改名、進退群、和私聊互通、重新生成、不在畫面上時的橫幅、世界書綁定。要跑在 dev 伺服器上。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'

const { page, sent, answer, find, go, say, systemOf, until, setApi, runSteps } = await openWithFakeApi(process.argv[2] ?? 'http://localhost:5173/')
const button = (name) => page.getByRole('button', { name, exact: true })
const sheet = (s) => find('[data-part=sheet]').locator(s)
const event = (text) => find('.log [data-event]').getByText(text, { exact: true }).last().waitFor()
const names = () => find('.log .name').allInnerTexts()
const idle = () => find('.typing').waitFor({ state: 'detached' })
const last = () => sent.at(-1).messages
let room = ''

async function sample() {
  await go('chat/room?id=club')
  await find('[data-part=top-bar] .title').getByText('读书会（3）', { exact: true }).waitFor()
  assert.deepEqual(await names(), ['小林', '他', '小林'])
  await say('明晚我来')
  await find('.typing').waitFor()
  await idle()
  assert.equal(await find('.log [data-side=him]').count(), 5)
}
async function create() {
  await setApi()
  answer.text = '小林：哇，三个人的群\n他：吵。\n<poke>小林 的头</poke>\n小林：你先手贱的\n<groupname>周末去哪</groupname>\n<options>\n大家好\n别吵\n周末去哪\n我请客\n</options>'
  await go('chat/home')
  await button('新对话').click()
  await sheet('[data-act=group]').click()
  assert.ok(await sheet('[data-act=done]').isDisabled())
  await sheet('[data-pick=c1]').click()
  await sheet('[data-pick=c2]').click()
  await sheet('[data-act=done]').click()
  await event('你邀请他、小林加入了群聊')
  await until('你先手贱的')
  await event('他拍了拍小林的头')
  await event('小林将群名改为「周末去哪」')
  await find('[data-part=top-bar] .title').getByText('周末去哪（2）', { exact: true }).waitFor()
  await idle()
  assert.deepEqual(await names(), ['小林', '他', '小林'])
  assert.equal(sent.length, 1)
  const system = systemOf(sent[0])
  for (const part of [/【他】[\s\S]*安静、细心/, /【小林】/, /名字：内容/, /<poke>/, /<groupname>/, /【他】\n[\s\S]*最近的私聊/]) assert.match(system, part)
  for (const not of [/<bond>/, /<status>/, /<cycle>/]) assert.doesNotMatch(system, not)
  room = new URL(page.url().replace('#/', '')).searchParams.get('id')
  await page.reload()
  await until('你先手贱的')
}
async function redo() {
  answer.text = '小林：换个开场\n他：嗯。'
  await find('.log [data-message]').last().click()
  await find('[data-action=again]').click()
  await until('换个开场')
  await idle()
  assert.equal(await find('[data-event=poke]').count(), 0)
  assert.equal(await find('[data-event=join]').count(), 1)
}
async function poke() {
  answer.text = '他：……\n<poke>我们家用户</poke>'
  await find('.log [data-side=him] [data-part=chat-face]').last().dblclick()
  await event('你拍了拍他')
  await until('……')
  await event('他拍了拍你')
  assert.match(last().filter((m) => m.role === 'user').at(-1).content, /拍了拍他）$/)
}
async function mention() {
  await idle()
  answer.text = '小林：叫我干嘛'
  await find('form textarea').fill('在吗 @')
  await find('[data-mention=all]').waitFor()
  await find('form textarea').fill('在吗 @小')
  assert.equal(await find('[data-mention]').count(), 1)
  await find('[data-mention=c2]').click()
  assert.equal(await find('form textarea').inputValue(), '在吗 @小林 ')
  await find('form [type=submit]').click()
  await until('叫我干嘛')
  assert.match(last().at(-1).content, /这次小林每个人都要说到话|小林/)
}
async function member() {
  await idle()
  await find('.log [data-side=him] [data-part=chat-face]').last().click()
  await sheet('[data-member=c2]').waitFor()
  await sheet('[data-set=nick] input').fill('爱哭鬼')
  await sheet('[role=switch]').click()
  await button('关闭').click()
  await until('叫我干嘛')
  assert.equal((await names()).at(-1), '爱哭鬼')
  answer.text = '爱哭鬼：我不该出声\n他：清净了。'
  await say('安静')
  await until('清净了。')
  await idle()
  assert.equal(await find('.log').getByText('我不该出声').count(), 0)
  assert.match(systemOf(sent.at(-1)), /爱哭鬼现在被禁言了/)
}
async function called() {
  await find('.info').click()
  await find('[data-screen=chat-group] [data-set=talk]').click()
  await sheet('[role=radio]').getByText('仅在被提及时发言').click()
  await find('[data-screen=chat-group] [data-set=talk]').getByText('仅在被提及时发言').waitFor()
  await find('[data-back]').click()
  await until('清净了。')
  const before = sent.length
  await say('自言自语')
  await until('自言自语')
  await page.waitForTimeout(500)
  assert.equal(sent.length, before)
  answer.text = '他：听到了。'
  await say('@他 你呢')
  await until('听到了。')
  await idle()
  assert.match(systemOf(sent.at(-1)), /这次只有他说话/)
}
async function info() {
  await find('.info').click()
  await find('[data-act=add]').click()
  assert.ok(await sheet('[data-pick=c1]').isDisabled())
  await sheet('[data-pick=c3]').click()
  await sheet('[data-act=done]').click()
  await find('[data-screen=chat-group] [data-member=c3]').click()
  await sheet('[data-act=out]').click()
  await page.getByRole('alertdialog').or(page.getByRole('dialog')).last().getByRole('button', { name: '移出群聊' }).click()
  await find('[data-screen=chat-group] [data-member=c3]').waitFor({ state: 'detached' })
  await find('[data-open=nickname]').click()
  await sheet('[data-set=name] input').fill('不许剧透')
  await sheet('[data-act=save-name]').click()
  await find('[data-open=nickname]').getByText('不许剧透').waitFor()
  await find('[data-back]').click()
  await event('你邀请暹罗加入了群聊')
  await event('暹罗已离开群聊')
  await event('你将群名改为「不许剧透」')
}
async function both() {
  // 私聊知道群裡聊過；群裡知道私聊過，關掉以後都不知道。
  answer.text = '嗯。'
  await go('chat/room?id=him')
  await say('只跟你说：我升职了')
  await until('嗯。')
  assert.match(systemOf(sent.at(-1)), /「不许剧透」这个群里[\s\S]*他：听到了。/)
  await idle()
  answer.text = '他：恭喜。'
  await go(`chat/room?id=${room}`)
  await say('@他 你知道了吗')
  await until('恭喜。')
  assert.match(systemOf(sent.at(-1)), /只跟你说：我升职了/)
  await idle()
  await go(`chat/group?id=${room}`)
  await find('[data-set=recall]').click()
  await sheet('[role=radio]').getByText('已停用').click()
  await find('[data-set=recall]').getByText('已停用').waitFor()
  await go(`chat/room?id=${room}`)
  answer.text = '他：谁？'
  await say('@他 那个呢')
  await until('谁？')
  assert.doesNotMatch(systemOf(sent.at(-1)), /我升职了/)
}
async function away() {
  await idle()
  answer.text = () => new Promise((done) => { setTimeout(done, 600, '他：人呢') })
  await say('@他 我走了')
  await go('music/player')
  const banner = find('[data-part=message-banner]')
  await banner.waitFor()
  assert.match(await banner.innerText(), /不许剧透\s*他：人呢/)
  await go('chat/home')
  assert.match(await find(`.list a[href*="${room}"]`).innerText(), /不许剧透[\s\S]*他：人呢/)
  assert.equal(await find(`.list a[href*="${room}"] [data-part=group-face]`).count(), 1)
}
async function disband() {
  await go(`chat/group?id=${room}`)
  await button('解散群聊').click()
  await page.getByRole('button', { name: '确定' }).click()
  await find('[data-screen=chat-list]').waitFor()
  assert.equal(await find(`.list a[href*="${room}"]`).count(), 0)
}

await runSteps([sample, create, redo, poke, mention, member, called, info, both, away, disband], '群聊：全部通過')
