// Agent 模式的整條路：從「＋」打開、查日曆再把計劃寫進去、舊的標記寫法不會重複做、先詢問的等你同意、停下來和出錯時留著做好的、找以前聊過的、傳歌和建歌單、權限、群聊裡是誰做的。要跑在 dev 伺服器上。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'

const { page, sent, answer, find, go, say, systemOf, until, setApi, runSteps } = await openWithFakeApi(process.argv[2] ?? 'http://localhost:5173/')
const button = (name) => page.getByRole('button', { name, exact: true })
const call = (tool, input = {}) => `<call tool="${tool}">${JSON.stringify(input)}</call>`
const step = (tool, state) => find(`.log [data-step=${tool}]${state ? `[data-state=${state}]` : ''}`).last()
const idle = () => find('.typing').waitFor({ state: 'detached' })
/** 照順序回答，一次一句。 */
const script = (...list) => { answer.text = () => list.shift() ?? '嗯' }
const lastResult = () => sent.at(-1).messages.filter((m) => m.role === 'user').at(-1).content

async function open() {
  await go('chat/home')
  await setApi()
  await go('chat/room?id=him')
  await button('更多功能').or(find('form .more')).first().click()
  await find('[data-go=agent]').click()
  await find('[data-screen=chat-agent]').waitFor()
  await find('[data-screen=chat-agent] .use [role=switch]').click()
  await find('[data-example=weekend]').click()
  await find('.log').waitFor()
  assert.equal(await find('form textarea').inputValue(), '这个周末适合出门吗？适合的话帮我安排一天')
  assert.match(await find('form textarea').getAttribute('placeholder'), /要做的事/)
}
async function plan() {
  script(`我看看你这几天\n${call('calendar_look', { from: '2026-12-29', days: 7 })}`, `周六空着\n${call('calendar_edit', { edits: '2027-01-02 14:00 一起看展' })}`, '<date>2027-01-02 14:00 一起看展</date>周六下午两点，记好了')
  await find('form [type=submit]').click()
  await until('周六下午两点，记好了')
  await idle()
  assert.equal(await step('calendar_look', 'done').count(), 1)
  await step('calendar_edit', 'done').getByText('新增 1/2 14:00 一起看展').waitFor()
  const first = systemOf(sent[0])
  assert.match(first, /- calendar_look \{"from"\?, "days"\?\}/)
  assert.doesNotMatch(first, /<date>…/)
  assert.match(sent[1].messages.at(-2).content, /calendar_look：2026-12-29（周二）/)
  assert.equal(sent.length, 3)
  await step('calendar_look').locator('.head').click()
  await step('calendar_look').locator('.text').getByText('2027-01-02（周六）').waitFor()
  await page.reload()
  await step('calendar_edit', 'done').waitFor()
  await go('calendar/day?date=2027-01-02')
  await page.getByText('一起看展', { exact: true }).first().waitFor()
  assert.equal(await page.getByText('一起看展', { exact: true }).count(), 1)
}
async function remembers() {
  // 下一次說話時，知道自己剛改過；用一般的標記也寫不進去第二次。
  await go('chat/room?id=him')
  script('好呀')
  await say('谢谢')
  await until('好呀')
  assert.match(systemOf(sent.at(-1)), /你最近已经做完了[\s\S]*更新日历[\s\S]*一起看展|你最近已经做完了[\s\S]*一起看展/)
}
async function approve() {
  script(`我帮你写下来\n${call('notes_write', { title: '周末清单', text: '带伞\n带相机' })}`, '写好了，记得看')
  await say('帮我列个清单')
  await step('notes_write', 'waiting').waitFor()
  assert.equal(await find('.typing').count(), 0)
  await step('notes_write').locator('[data-act=approve]').click()
  await until('写好了，记得看')
  await idle()
  await find('.log .card').getByText('周末清单').waitFor()
  script(`再写一篇\n${call('notes_write', { title: '别写', text: '不要' })}`, '那就不写了')
  await say('再来一篇')
  await step('notes_write', 'waiting').locator('[data-act=refuse]').click()
  await until('那就不写了')
  await idle()
  await step('notes_write', 'denied').waitFor()
  assert.match(lastResult(), /没有同意/)
  await go('notes/home')
  await page.getByText('周末清单').first().waitFor()
  assert.equal(await page.getByText('别写').count(), 0)
}
async function away() {
  await go('chat/room?id=him')
  script(`我写一下\n${call('notes_write', { title: '晚点', text: '看' })}`, '好了')
  await say('写一篇')
  await step('notes_write', 'waiting').waitFor()
  await page.waitForTimeout(100)
  const asked = sent.length
  // 離開再回來，還在等。
  await go('notes/home')
  await go('chat/room?id=him')
  await step('notes_write', 'waiting').waitFor()
  assert.equal(sent.length, asked)
  await find('form [data-role=stop]').click()
  await idle()
  await step('notes_write', 'failed').waitFor()
  assert.equal(await find('.log [data-state=waiting]').count(), 0)
  await until('我写一下')
}
async function broken() {
  // 做到一半 API 出錯：做好的留著，可以重試。
  let n = 0
  answer.text = () => { if (++n === 2) answer.status = 200; if (n === 1) { answer.status = 500; return `查查\n${call('calendar_look', { from: '2026-12-29', days: 1 })}` } return '查好了' }
  await say('今天有什么')
  await find('.log').getByRole('button', { name: '重试' }).waitFor()
  await step('calendar_look', 'done').waitFor()
  answer.status = 200
  script('今天没有安排')
  await find('.log').getByRole('button', { name: '重试' }).click()
  await until('今天没有安排')
}
async function recall() {
  script(`等我想想\n${call('chat_find', { word: '餐厅 吃完面' })}`, '想起来了')
  await say('我们约了什么')
  await until('想起来了')
  await idle()
  assert.match(lastResult(), /chat_find：[\s\S]*到啦，刚吃完面/)
}
async function songs() {
  await page.route(/music-api\.gdstudio\.xyz/, async (route) => {
    const url = new URL(route.request().url())
    const word = url.searchParams.get('name') ?? new URLSearchParams(route.request().postData() ?? '').get('name') ?? ''
    const [title] = word.split(' ')
    await route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(/没有/.test(word) ? [] : [{ id: 100 + title.length, name: title, artist: ['林深'], album: '夜', pic_id: '', lyric_id: 1, source: 'netease' }]) })
  })
  script(`挑几首\n${call('music_list', { name: '睡前', songs: '1. 晚安 - 林深\n海浪声 - 林深\n没有这首 - 谁' })}${call('music_send', { song: '晚安 - 林深' })}`, '先听第一首')
  await say('做个睡前歌单')
  await until('先听第一首')
  await idle()
  await step('music_list', 'done').getByText('「睡前」，2 首').waitFor()
  assert.match(lastResult(), /没有找到：没有这首 - 谁/)
  assert.equal(await find('.log .card').getByText('睡前', { exact: true }).count(), 1)
  await find('.log .card').filter({ hasText: '晚安' }).last().getByRole('link', { name: '打开' }).click()
  await find('[data-screen=music-player] .title').getByText('晚安').waitFor()
  assert.ok(!page.url().includes('song='))
}
async function permissions() {
  await go('chat/agent?id=him')
  await find('[data-tool=weather_look] button').nth(2).click()
  await go('chat/room?id=him')
  script('好')
  await say('嗯')
  await until('好')
  assert.doesNotMatch(systemOf(sent.at(-1)), /weather_look/)
  assert.doesNotMatch(systemOf(sent.at(-1)), /notes_find/)
}
async function group() {
  await go('chat/group?id=club')
  await find('[data-open=agent]').click()
  await find('[data-screen=chat-agent] .use [role=switch]').click()
  await go('chat/room?id=club')
  script(`小林：我看看啊\n${call('calendar_look', { days: 2 })}`, '小林：没事\n他：那就聚。')
  await say('明天有空吗')
  await until('那就聚。')
  await idle()
  await step('calendar_look', 'done').waitFor()
  await go('chat/home')
  assert.match(await find('.list a[href*="club"]').innerText(), /他：那就聚。/)
}

await runSteps([open, plan, remembers, approve, away, broken, recall, songs, permissions, group], 'Agent 模式：全部通過')
