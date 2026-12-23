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
  await find('.links a').click()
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
const steps = [withoutApi, setApi, reply, redo, away, settings, cards, draft, prompts]
try {
  for (const step of steps) {
    try { await step() } catch (err) { await page.screenshot({ path: process.env.SHOT ?? 'chat-check-failed.png' }); console.error(`failed at ${step.name}`); throw err }
  }
  assert.deepEqual(errors, [])
  console.log('Chat, retry, regenerate, background reply, memory, card files, drafts and presets passed')
} finally { await browser.close() }
