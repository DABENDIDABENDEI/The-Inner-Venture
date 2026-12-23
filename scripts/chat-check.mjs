// 聊天、角色卡、提示詞的整條路：用假的 API（攔截請求）看送出的內容和畫面，不會連到真的服務。
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)('playwright')
const base = process.argv[2] ?? 'http://localhost:5173/'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
page.setDefaultTimeout(8000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
await page.addInitScript(() => {
  localStorage.setItem('baby:lock.enabled', 'false')
  localStorage.setItem('baby:locale', '"zh-CN"')
})
const sent = []
let answer = { status: 200, text: '' }
await page.route('https://fake.test/**', async (route) => {
  sent.push(route.request().postDataJSON())
  const { status, text } = answer
  if (status !== 200) return route.fulfill({ status, body: '{"error":{"message":"no"}}' })
  const parts = text.match(/[\s\S]{1,6}/g) ?? []
  const body = [...parts.map((content) => ({ choices: [{ delta: { content } }] })), { choices: [{ delta: {}, finish_reason: 'stop' }] }]
    .map((d) => `data: ${JSON.stringify(d)}\n\n`).join('') + 'data: [DONE]\n\n'
  return route.fulfill({ status, contentType: 'text/event-stream', headers: { 'access-control-allow-origin': '*' }, body })
})
const find = (s) => page.locator(s)
const go = async (path) => { await page.goto(`${base}#/app/${path}`); await page.waitForTimeout(150) }
const bubbles = () => find('.log [data-part=bubble]').allInnerTexts()
const say = async (text) => { await find('form textarea').fill(text); await find('form [type=submit]').click() }
const systemOf = (body) => body.messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n')
const until = (text) => find('.log').getByText(text, { exact: true }).first().waitFor()

async function withoutApi() {
  await go('chat/room?id=lin')
  await until('还没设定 API，现在是示范回复。')
  await say('你好')
  await until('你好')
  await find('.typing').waitFor()
  await find('.typing').waitFor({ state: 'detached' })
  assert.equal(await find('.log [data-message]').count(), 3)
}
async function setApi() {
  await page.evaluate(() => {
    const params = { temperature: 1, useTemperature: true, maxTokens: 500, contextLength: 32768, topP: 1, useTopP: false, stream: true }
    localStorage.setItem('baby:api.profiles', JSON.stringify([{ id: 'p', name: 'fake', provider: 'custom', endpoint: 'https://fake.test/v1', apiKey: 'x', model: 'fake-1', params }]))
  })
  await page.reload()
}
async function reply() {
  await go('chat/room?id=him')
  answer.text = '<think>想一下</think>到家就好。\n早点睡。\n<status>在等你</status>'
  await say('水族馆好漂亮')
  await until('早点睡。')
  await until('他改了自己的状态')
  assert.equal(await find('.who').innerText(), '在等你')
  assert.ok(!(await bubbles()).join().includes('think'))
  const body = sent.at(-1)
  assert.match(systemOf(body), /安静、细心/)
  assert.match(systemOf(body), /整面墙的水母/)
  assert.match(systemOf(body), /上班族/)
  assert.deepEqual(body.messages.filter((m) => m.role === 'user').at(-1).content, '水族馆好漂亮')
  await page.reload()
  await until('早点睡。')
}
async function redo() {
  answer.text = '换一种说法。'
  await find('.log [data-message]').last().click()
  await find('[data-action=again]').click()
  await until('换一种说法。')
  assert.ok(!(await bubbles()).includes('早点睡。'))
  answer.status = 401
  await say('在吗')
  await until('API 密钥不对，或没有权限。')
  answer = { status: 200, text: '在。' }
  await find('.notice button').click()
  await until('在。')
}
async function away() {
  answer.text = '你去哪了？'
  await say('先走了')
  await find('[data-back]').click()
  await find('.list [data-part=badge]').first().waitFor()
  assert.match(await find('.list a').first().innerText(), /你去哪了？/)
}
async function settings() {
  await go('chat/settings?id=him')
  await find('.card textarea').fill('答应过去看海')
  await find('.card input').first().fill('小雨')
  await page.waitForTimeout(700)
  await go('chat/room?id=him')
  await page.getByText('小雨', { exact: true }).waitFor()
  answer.text = '好。'
  await say('嗯')
  await until('好。')
  assert.match(systemOf(sent.at(-1)), /你记得的事：\n答应过去看海/)
  assert.doesNotMatch(systemOf(sent.at(-1)), /小雨/)
}
async function cards() {
  await go('character/edit?id=c1')
  await find('.save:enabled').waitFor()
  await page.getByRole('tab', { name: '世界书' }).click()
  await page.getByRole('button', { name: '为他写一本' }).click()
  await find('[data-screen=worldbook-book] .end button').click()
  await find('[aria-modal=true] .field input').first().fill('海边')
  await find('[aria-modal=true] .field input').last().fill('看海')
  await find('[aria-modal=true] textarea').fill('你们约好冬天去看海。')
  await find('[aria-modal=true] .btns button').last().click()
  await find('.card .title').waitFor()
  await go('character/edit?id=c1')
  await page.getByRole('tab', { name: '进阶' }).click()
  await find('.fields textarea').nth(1).fill('每句都很短。')
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '存成图片' }).click()])
  const path = await file.path()
  await find('.save').click()
  await find('[data-screen=character-list]').waitFor()
  await find('input[type=file]').setInputFiles({ name: file.suggestedFilename(), mimeType: 'image/png', buffer: await readFile(path) })
  await find('[data-screen=character-edit]').waitFor()
  await find('.ava [data-part=avatar]').waitFor()
  await page.getByRole('tab', { name: '世界书' }).click()
  await page.getByRole('switch', { name: '绑定「他的世界」', checked: true }).waitFor()
  await page.getByRole('link', { name: '和他聊天' }).click()
  await until('到家了吗？记得吃饭。')
  await page.getByRole('button', { name: '换一句开场白' }).click()
  await until('今天也下雨。你带伞了吗？')
  answer.text = '好，去看海。'
  await say('什么时候去看海')
  await until('好，去看海。')
  const { messages } = sent.at(-1)
  assert.equal(messages.at(-1).content, '每句都很短。')
  assert.equal(messages.filter((m) => m.content.includes('你们约好冬天去看海。')).length, 1)
  assert.match(systemOf(sent.at(-1)), /说话方式的示例.*\n小猫：今天好累。/)
}
async function draft() {
  await go('character/edit')
  await find('.field input').first().fill('阿澄')
  await find('.foot button').click()
  answer.text = '好的\n```json\n{"name":"别人","tagline":"电台主持人","tags":["夜晚"],"greeting":"还没睡？"}\n```'
  await find('[role=dialog] .btns button').last().click()
  await find('[role=dialog]').waitFor({ state: 'detached' })
  assert.deepEqual(await find('.fields input').evaluateAll((els) => els.map((e) => e.value)), ['阿澄', '电台主持人', '夜晚'])
  await find('.save').click()
  await page.getByText('电台主持人').waitFor()
}
async function prompts() {
  await go('prompts/home')
  await page.getByRole('button', { name: '另存一组' }).click()
  await page.getByRole('tab', { name: /副本/, selected: true }).waitFor()
  await find('.end button').click()
  await find('[role=dialog] .field input').fill('语气')
  await page.getByRole('radio', { name: '用户' }).or(page.getByRole('tab', { name: '用户' })).click()
  await page.getByRole('button', { name: '他的名字', exact: true }).click()
  assert.equal(await find('[role=dialog] textarea').inputValue(), '{{char}}')
  await find('[role=dialog] .btns button').last().click()
  await find('[role=dialog]').waitFor({ state: 'detached' })
  await go('chat/room?id=lin')
  answer.text = '来了。'
  await say('在吗')
  await until('来了。')
  assert.deepEqual(sent.at(-1).messages.at(-1), { role: 'user', content: '小林' })
  await go('prompts/preview?chat=lin')
  await find('.timeline').waitFor()
  assert.match(await find('main').innerText(), /副本/)
}
async function links() {
  await go('music/player')
  await find('.stage').first().waitFor()
  await go('chat/room?id=cat')
  await page.getByRole('button', { name: '更多功能' }).click()
  await find('[data-source="music/song"]').click()
  answer.text = '喵，好听。\n<post>今天听了一首歌\n水面很亮</post><memo>他喜欢的歌\n深海</memo>'
  await find('.pick').first().click()
  await until('喵，好听。')
  await find('.log').getByText('他发了一条动态、写了一则备忘录').waitFor()
  assert.match(sent.at(-1).messages.map((m) => m.content).join('\n'), /分享了一首歌/)
  assert.match(systemOf(sent.at(-1)), /正在听：《/)
  await go('chat/settings?id=cat')
  await find('[data-link="space/post"] [role=switch]').click()
  await go('chat/room?id=cat')
  answer.text = '<post>偷偷发</post>嗯。'
  await say('喵')
  await until('嗯。')
  assert.doesNotMatch(systemOf(sent.at(-1)), /<post>/)
  await go('space/home')
  await page.getByRole('tab', { name: '他们的动态' }).click()
  await find('[data-author=him]').filter({ hasText: '水面很亮' }).filter({ hasText: '暹罗' }).waitFor()
  assert.equal(await page.getByText('偷偷发').count(), 0)
  await find('[data-author=him] a[aria-label="留言"]').first().click()
  answer.text = '因为你也在听。'
  await say('怎么突然发动态')
  await find('.comments').getByText('因为你也在听。').waitFor()
  assert.match(systemOf(sent.at(-1)), /高冷/)
  await go('character/edit?id=c3')
  await page.getByRole('link', { name: '看他的手机' }).click()
  await page.getByText('趁暹罗不注意').waitFor()
  await find('.unlock').click()
  await find('[data-app=memo]').click()
  await page.getByText('他喜欢的歌').waitFor()
  assert.equal(await find('.memo').count(), 1)
  await find('[data-back]').click()
  await find('[data-app=chats]').click()
  await find('.chat').first().waitFor()
  assert.equal(await find('.chat').count(), 1)
  assert.match(await find('.chat').innerText(), /小猫/)
}
/** 換身分、換角色都在當下的畫面，而且只影響該影響的地方。 */
async function switching() {
  const identity = async (name) => { await find('[data-role=me]').first().click(); await page.getByRole('radio', { name }).click() }
  await go('chat/room?id=cat')
  await identity('画画的我')
  await page.getByText('现在你是「画画的我」').waitFor()
  answer.text = '老师好。'
  await say('是我')
  await until('老师好。')
  assert.match(systemOf(sent.at(-1)), /画画的我/)
  assert.doesNotMatch(systemOf(sent.at(-1)), /波斯小猫猫/)
  await go('chat/room?id=lin')
  answer.text = '在写剧本。'
  await say('在干嘛')
  await until('在写剧本。')
  assert.match(systemOf(sent.at(-1)), /波斯小猫猫/)
  await go('chat/home')
  assert.equal(await find('.mask').count(), 1)
  await page.getByRole('button', { name: '新对话' }).click()
  await find('[data-character=c3]').click()
  await find('[data-role=me][aria-label*="画画的我"]').waitFor()
  await go('his-phone/home?with=c3')
  await page.reload()
  await find('.unlock').click()
  await find('[data-app=chats]').click()
  await find('.chat').first().waitFor()
  assert.match(await find('.chat').first().innerText(), /老师/)
  await page.goBack()
  await find('.dock, [data-app=chats]').first().waitFor()
  await find('.shelf [data-person=c2]').click()
  await page.getByText('趁小林不注意').waitFor()
  await find('.shelf [data-person=c3]').click()
  await page.getByText('趁暹罗不注意').waitFor()
  await find('.unlock').waitFor()
  await go('pomodoro/home')
  await find('[data-role=companion]').click()
  await find('[data-person=c3]').click()
  await page.getByText('和暹罗一起专注了').waitFor()
  await go('music/player?together=1')
  await find('[data-role=companion]').click()
  await find('[data-person=c2]').click()
  await find('[data-part=together]').getByText('小林').waitFor()
  await find('[data-part=together]').getByRole('button', { name: '关闭' }).click()
  await go('calendar/home')
  await find('[data-owner=char]').click()
  await page.getByRole('button', { name: /点一下换人/ }).click()
  await find('[data-person=c3]').click()
  await page.getByRole('button', { name: /正在看暹罗的日历/ }).waitFor()
  await go('persona/home')
  await page.getByText('暹罗认识这个你').waitFor()
}
async function space() {
  await go('space/home')
  await page.getByRole('button', { name: '发动态', exact: true }).click()
  await page.getByRole('textbox', { name: '发动态' }).fill('写到一半')
  await find('.as').click()
  await page.getByRole('radio', { name: '画画的我' }).click()
  await page.getByText('现在是「画画的我」的空间').waitFor()
  await find('.as', { hasText: '画画的我' }).waitFor()
  assert.equal(await page.getByRole('textbox', { name: '发动态' }).inputValue(), '写到一半')
  await find('.chip[aria-pressed=true]').first().waitFor()
  for (const chip of await find('.chip[aria-pressed=true]').all()) await chip.click()
  await find('.chip[data-person=c3]').click()
  await find('.chip[data-person=c2]').click()
  await page.getByRole('textbox', { name: '发动态' }).fill('今天画了一片海')
  answer.text = '看到了。'
  const asked = sent.length
  await page.getByRole('button', { name: '发布' }).click()
  const post = find('[data-author=me]').filter({ hasText: '今天画了一片海' })
  await post.getByText('暹罗').waitFor()
  await post.getByText('小林').waitFor()
  assert.equal(sent.length - asked, 2)
  assert.equal(await page.getByText('失眠第三天').count(), 0)
  const asks = sent.slice(asked).map((r) => r.messages.at(-1).content)
  // 小林認識的是另一個你，暹羅認識的就是這個你。
  assert.equal(asks.filter((x) => x.includes('不是同一个人')).length, 1)
  assert.match(asks.find((x) => x.includes('不是同一个人')), /画画的我和平常跟你聊天的小猫/)
}
async function kept() {
  const now = new Date()
  const date = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`
  await go(`calendar/day?date=${date}`)
  await page.getByRole('radio', { name: '生气' }).click()
  await find('[role=radio][aria-checked=true][aria-label="生气"]').waitFor()
  await go('notes/edit')
  await page.getByLabel('标题').fill('留下来的随笔')
  await page.getByRole('button', { name: '保存' }).click()
  await page.getByText('留下来的随笔').first().waitFor()
  await go('photo-wall/home')
  await find('input[type=file]').setInputFiles({ name: 'sea.png', mimeType: 'image/png', buffer: await page.screenshot() })
  await page.getByText('照片已经贴上墙了').waitFor()
  await page.reload()
  await page.getByRole('button', { name: 'sea' }).waitFor()
  await go('notes/home')
  await page.getByText('留下来的随笔').first().waitFor()
  await go('chat/room?id=him')
  answer.text = '怎么了？'
  await say('哼')
  await until('怎么了？')
  assert.match(systemOf(sent.at(-1)), /今天的心情：生气/)
  await go('pomodoro/home')
  await page.getByRole('button', { name: /^聊天，/ }).click()
  answer.text = '专心。'
  await find('.panel input').fill('好累')
  await find('.panel [type=submit]').click()
  await find('.panel').getByText('专心。').waitFor()
}
const steps = [withoutApi, setApi, reply, redo, away, settings, cards, draft, prompts, links, switching, space, kept]
try {
  for (const step of steps) {
    try { await step() } catch (err) { await page.screenshot({ path: process.env.SHOT ?? 'chat-check-failed.png' }); console.error(`failed at ${step.name}`); throw err }
  }
  assert.deepEqual(errors, [])
  console.log('Chat, retry, regenerate, background reply, memory, card files, drafts, presets, app links and switching passed')
} finally { await browser.close() }
