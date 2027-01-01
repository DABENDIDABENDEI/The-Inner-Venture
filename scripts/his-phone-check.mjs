// 角色手機的整條路：拿起時自己產生內容、沒看過的有圓點、角色設的密碼、隔一陣子接著更新而且不重複、藏起來的東西、用他的手機發訊息、你們的群聊也在他手機裡、被發現後他來聊天找你、聊天時角色自己寫、清空、失敗和沒設定 API。時間用假的。要跑在 dev 伺服器上。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'

const { page, answer, sent, find, go, say, systemOf, until, setApi, runSteps } = await openWithFakeApi(process.argv[2] ?? 'http://localhost:5173/')
const DAY = 24 * 3_600_000
const button = (name) => page.getByRole('button', { name, exact: true })
const status = (kind) => find(`[data-part=phone-status][data-kind=${kind}]`)
const asked = () => sent.filter((b) => JSON.stringify(b).includes('photos：'))
const type = async (code) => { for (const n of code) await find('.keys').getByText(n, { exact: true }).click() }
const unlock = async (code) => { await find('.unlock').click(); if (code) await type(code) }
const more = async () => { await find('[data-act=more]').click() }
const lock = async () => { await more(); await find('[data-act=lock]').click(); await find('.unlock').waitFor() }
const enter = async (app) => {
  await find(`[data-app=${app}]`).click()
  await find(`[data-screen=his-phone-${app}]`).locator('.memo, .shot, .chat, [data-part=list-row], .now, .none').first().waitFor()
}
const leave = async () => { await find('[data-act=home]').click(); await find('[data-app=memo]').waitFor() }
const visit = async (who) => { await go(`his-phone/phone?with=${who}`); await page.reload(); await find('.unlock').waitFor() }

const FIRST = {
  lock: { code: '0412', hint: '第一次一起看海的日子', open: '4 月 12 日，第一次一起看海', give: '再想想，那天风很大' },
  look: { tone: 'mist', wall: '海边的晚霞' },
  draft: { old: ['你睡了吗'], text: '晚安' },
  usage: { pickups: 40, note: '睡前一直停在同一个对话', apps: [{ name: '消息', minutes: 80 }, { name: '音乐', minutes: 30 }] },
  songs: [{ name: '晴天', artist: '周杰伦' }],
  bills: [{ what: '便利店', amount: -12, at: '2026-12-26 23:15' }],
  memos: [{ title: '周五前', body: '交报告\n还小说', at: '2026-12-28 09:10' }],
  photos: [{ what: '窗边打瞌睡的猫', note: '又占我位置', at: '2026-12-27 15:00' }, { what: '便利店的热牛奶', at: '2026-12-26 23:20' }, { what: '你走远的背影', gone: 12, secret: '怕你看到' }],
  web: [{ kind: 'search', text: '猫为什么喜欢纸箱', at: '2026-12-27 15:05' }, { kind: 'page', text: '周末看海路线', at: '2026-12-28 12:00' }],
  calls: [{ name: '房东', out: false, minutes: 0, mail: '水管的事明天去看', at: '2026-12-28 10:00' }, { name: '阿棠', out: true, minutes: 6, at: '2026-12-27 22:00' }],
  chats: [{ name: '阿棠', at: '2026-12-28 18:30', lines: [{ me: false, text: '今晚加班吗' }, { me: true, text: '其实有点想见一个人', gone: true }, { me: true, text: '不加，要早点回去' }] }],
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
  await find('[data-app=memo]').waitFor()
  await status('busy').waitFor()
  release()
  await status('done').getByText('更新于 20:00').waitFor()
  assert.equal(asked().length, 1)
  const task = asked()[0].messages.at(-1).content
  for (const part of ['2026-12-22 20:00', '2026-12-29 20:00', '不要写和']) assert.ok(task.includes(part), part)
  assert.equal(await find('.app .new').count(), 7)
  assert.equal(await find('[data-part=his-screen]').first().evaluate((el) => el.closest('[data-tone]').dataset.tone), 'mist')
}
async function contents() {
  await enter('memo')
  await page.getByText('周五前').click()
  await page.getByText('还小说').waitFor()
  await leave()
  assert.equal(await find('.app .new').count(), 6)
  await enter('album')
  assert.equal(await find('.shot').count(), 2)
  await page.getByRole('button', { name: '又占我位置' }).click()
  await find('[data-part=his-photo]').getByText('窗边打瞌睡的猫').waitFor()
  await button('下一张').click()
  await find('[data-part=his-photo]').getByText('便利店的热牛奶').waitFor()
  // 看圖只佔一頁：返回一次就回到相簿。
  await find('[data-back]').click()
  await find('.shot').first().waitFor()
  await leave()
  await enter('browser')
  assert.deepEqual(await find('[data-part=list-row] .text').allInnerTexts(), ['周末看海路线', '猫为什么喜欢纸箱'])
  await leave()
  await enter('chats')
  await page.getByRole('button', { name: /阿棠/ }).click()
  await page.getByText('今晚加班吗', { exact: true }).waitFor()
  await leave()
  for (const [app, text] of [['music', '晴天'], ['wallet', '便利店'], ['usage', '睡前一直停在同一个对话']]) {
    await enter(app)
    await find('main, [data-part=his-screen]').first().getByText(text).first().waitFor()
    await leave()
  }
  await enter('calls')
  await page.getByRole('button', { name: /房东/ }).click()
  await page.getByText('水管的事明天去看').waitFor()
  await leave()
  assert.equal(await find('.app .new').count(), 0)
}
/** 藏起來的東西：收回的訊息、刪掉的照片、草稿怎麼改出來的。 */
async function secrets() {
  await enter('chats')
  await page.getByRole('button', { name: /阿棠/ }).click()
  assert.equal(await page.getByText('其实有点想见一个人').count(), 0)
  await find('[data-act=recalled]').click()
  await page.getByText('其实有点想见一个人').waitFor()
  await find('[data-part=found]').getByText('隐藏内容 1 / 4').waitFor()
  await leave()
  await enter('album')
  await find('[data-act=bin]').click()
  await find('.shot').click()
  await page.getByText('怕你看到').waitFor()
  await leave()
  await enter('chats')
  assert.match(await find('[data-chat=us]').innerText(), /\[草稿\]\s*晚安/)
  await find('[data-chat=us]').click()
  await find('[data-part=his-draft]').getByText('你睡').waitFor()
  await page.getByText('未发送的草稿，修改过 1 次').waitFor()
  assert.equal((await find('[data-part=his-draft]').innerText()).trim(), '晚安')
  await leave()
}
/** 用他的手機發訊息：對方會回。放下之後他一定會發現，自己來聊天找你。 */
async function pretend() {
  await go('chat/room?with=c2')
  answer.text = '在。'
  await say('在吗')
  await until('在。')
  await visit('c2')
  await unlock('0412')
  await enter('chats')
  await page.getByRole('button', { name: /阿棠/ }).click()
  answer.text = (asked) => (JSON.stringify(asked).includes('你是阿棠') ? '阿棠：你怎么突然这么客气' : '你是不是用我的手机回阿棠了')
  await page.getByRole('textbox', { name: '以小林的身份发送' }).fill('谢谢你一直陪我加班')
  await button('发送').click()
  await page.getByText('你怎么突然这么客气', { exact: true }).waitFor()
  await page.getByText('由你发送').waitFor()
  const before = sent.length
  await leave()
  await go('games/home')
  await page.clock.runFor(9000)
  const banner = find('[data-part=message-banner]')
  await banner.getByText('你是不是用我的手机回阿棠了').waitFor()
  const cue = JSON.stringify(sent[before].messages)
  for (const part of ['你现在发现了', '谢谢你一直陪我加班']) assert.ok(cue.includes(part), part)
  await banner.click()
  await until('你是不是用我的手机回阿棠了')
  // 之後聊天他也記得被看過。
  answer.text = '下次直接问我。'
  await say('对不起嘛')
  await until('下次直接问我。')
  assert.match(systemOf(sent.at(-1)), /看过你的手机，你已经发现了/)
  await visit('c2')
  await unlock('0412')
}
/** 你們都在的群聊：他手機裡看得到真的內容；用他的手機說一句，會真的出現在群裡，其他成員馬上接話。 */
async function group() {
  await go('chat/room?id=club')
  // 範例資料裡沒有的句子，才等得到真的回覆。
  answer.text = '他：我刚看到第五章。'
  await say('你们看到哪了')
  await until('我刚看到第五章。')
  await find('[data-role=stop]').waitFor({ state: 'detached' })
  await visit('c2')
  await find('.notices, [data-part=his-screen]').first().getByText('他：我刚看到第五章。').waitFor()
  await unlock('0412')
  await enter('chats')
  assert.match(await find('[data-chat=club]').innerText(), /读书会\s*他：我刚看到第五章。/)
  await find('[data-chat=club]').click()
  await find('.line[data-from=them] .by').getByText('他', { exact: true }).first().waitFor()
  assert.equal(await find('.line[data-from=him]').first().innerText(), '这周那本我一个晚上就看完了')
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/his-group.png` })
  answer.text = (asked) => (JSON.stringify(asked).includes('可能不是') ? '他：说好不剧透的人是你吧' : '你又拿我手机了？')
  await page.getByRole('textbox', { name: '以小林的身份发送' }).fill('最后他们在一起了')
  await button('发送').click()
  await find('.line[data-from=him]').getByText('最后他们在一起了').waitFor()
  await find('.line[data-from=them]').getByText('说好不剧透的人是你吧').waitFor()
  await leave()
  await go('chat/room?id=club')
  await until('最后他们在一起了')
  await until('说好不剧透的人是你吧')
  // 等他發現完，下一步才不會被打斷。
  await page.clock.runFor(9000)
  await go('chat/room?with=c2')
  await until('你又拿我手机了？')
  await visit('c2')
  await unlock('0412')
}
async function passcode() {
  await lock()
  await find('.unlock').click()
  await page.getByText('第一次一起看海的日子').waitFor()
  for (const wrong of ['1111', '2222', '3333']) {
    assert.equal(await button('查看密码').count(), 0)
    await type(wrong)
    await page.getByText('密码错误').waitFor()
  }
  await page.getByText('再想想，那天风很大').waitFor()
  await button('查看密码').click()
  await page.getByText('密码：0412').waitFor()
  await type('0412')
  await find('[data-app=memo]').waitFor()
  await find('[data-part=found]').getByText('4 月 12 日，第一次一起看海').waitFor()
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
  await page.getByText('你最近下班都很准时', { exact: true }).waitFor()
}
async function inChat() {
  // 會不會被發現是抽的，這裡不要他剛好來找你；換成對話的網址後畫面會重新載入，等好了再打字。
  await page.evaluate(() => { Math.random = () => 0.99 })
  await go('chat/room?with=c2')
  await page.waitForURL(/chat\/room\?id=/)
  await find('.log').waitFor()
  answer.text = '好，记下了\n<memo>答应的事\n周末去看海</memo>\n<passcode>0101\n新的一年</passcode>\n<wallpaper>雨夜的窗</wallpaper>'
  await say('周末去看海好不好')
  await until('好，记下了')
  await find('.log').getByText('更新了备忘录；更改了手机密码；更换了手机壁纸').waitFor()
  assert.match(systemOf(sent.at(-1)), /你的手机里有这些[\s\S]*周五前[\s\S]*雨后的路口[\s\S]*锁屏密码：0412/)
  // 再寫一次一樣的：什麼都沒改，不顯示。
  answer.text = '说好了喔\n<memo>答应的事\n周末去看海！</memo>\n<passcode>0101\n新的一年</passcode>'
  await say('一言为定')
  await until('说好了喔')
  await page.waitForTimeout(300)
  assert.equal(await find('.log').getByText('更新了备忘录').count(), 1)
  const system = systemOf(sent.at(-1))
  assert.match(system, /答应的事：周末去看海/)
  assert.match(system, /更新了备忘录；更改了手机密码；更换了手机壁纸/)
  assert.match(system, /手机壁纸：雨夜的窗/)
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
  await more()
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
  await more()
  await button('更新内容').click()
  await status('failed').getByText('API 密钥无效或没有权限').waitFor()
  answer.status = 200
  answer.text = JSON.stringify({ memos: [{ title: '新年', body: '少熬夜' }] })
  await button('重试').click()
  await status('done').getByText('更新于 10:00').waitFor()
  // 鎖著時更新，用提示說。
  await lock()
  await more()
  await button('更新内容').click()
  await find('[data-part=toast]').getByText('已更新内容').waitFor()
  await unlock('0101')
  // 清空：內容和密碼都沒有了，和你的聊天還在。
  await more()
  await button('清空手机内容').click()
  await button('清空').click()
  await status('none').waitFor()
  await enter('memo')
  await page.getByText('暂无内容').waitFor()
  await leave()
  await enter('chats')
  assert.deepEqual(await find('.chat').evaluateAll((all) => all.map((x) => x.dataset.chat)), ['us', 'club'], '真的聊天還在')
  await leave()
  await lock()
  await unlock()
  await find('[data-app=memo]').waitFor()
}

await runSteps([withoutApi, madeOnOpen, contents, secrets, passcode, pretend, group, nextDay, inChat, settings], '角色手機：全部通過')
