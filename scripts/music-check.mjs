// 音樂的整條路：不登入搜尋、播放、收藏、匯入歌單、本機檔案；自己的伺服器、掃碼和 Cookie 登入、讀歌單、登出；一起聽。外面的服務是假的。要跑在 dev 伺服器上。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'
import { fakeMusic, SERVER, wavFile } from './fake-music.mjs'

const base = process.argv[2] ?? 'http://localhost:5173/'
const { page, sent, answer, find, go, say, systemOf, until, setApi, runSteps } = await openWithFakeApi(base)
const music = await fakeMusic(page)
const toast = (text) => find('[data-part=toast]').getByText(text).last().waitFor()
const row = (title) => find('[data-part=list-row]').filter({ hasText: title }).first()
const button = (name) => page.getByRole('button', { name, exact: true })
const sheet = find('[aria-modal=true]')
const sure = () => find('[role=alertdialog]').getByRole('button').last().click()
const asked = (type) => music.asked.filter((x) => x.types === type || x.path === type).length
const place = async () => Number(await page.getByRole('slider').getAttribute('aria-valuenow'))
const title = () => find('[data-screen=music-player] .meta .title').innerText()
const playlists = async () => { await go('music/library'); await page.getByRole('tab', { name: '歌单' }).click() }
const until2 = async (what, test) => {
  for (let i = 0; i < 40; i++) { if (await test()) return; await page.waitForTimeout(150) }
  throw new Error(`timeout: ${what}`)
}

/** 沒登入：打字搜尋（停下來才查一次）、播放、進度會走、跳到指定位置。 */
async function search() {
  await go('music/home')
  await find('[data-chart=hot]').waitFor()
  await page.getByRole('searchbox').pressSequentially('水底', { delay: 60 })
  await row('月亮掉进水底').waitFor()
  assert.equal(asked('search'), 1)
  assert.equal(await find('.cats').getByText('专辑').count(), 0)
  await button('播放 水底').click()
  await find('[data-screen=music-player]').waitFor()
  await until2('playing', async () => await place() > 0)
  await find('[data-part=lyrics]').getByText('水面很亮').first().waitFor()
  assert.equal(await title(), '水底')
}
async function controls() {
  await button('下一首').click()
  await until2('next', async () => await title() === '月亮掉进水底')
  await button('播放列表').click()
  await sheet.getByText('慢车').waitFor()
  await sheet.getByRole('button', { name: '移除 慢车' }).click()
  assert.equal(await sheet.getByText('慢车').count(), 0)
  await sheet.getByRole('button', { name: '播放 四月' }).click()
  await page.keyboard.press('Escape')
  await until2('jump', async () => await title() === '四月')
  await find('[data-act=mode]').click()
  await button('单曲循环').waitFor()
  await button('暂停').click()
  await button('播放').waitFor()
  const box = await page.getByRole('slider').boundingBox()
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  assert.ok(await place() > 25)
  // 重新打開：清單和位置還在，不會自己開始播。
  await page.reload()
  await button('播放').waitFor()
  assert.equal(await title(), '四月')
  assert.ok(await place() > 20)
  await button('单曲循环').click()
  await button('随机播放').click()
}
/** 平常走官方的播放網址，放不出來才問公開音源；要付費的說明原因並換下一首。 */
async function cannotPlay() {
  await go('music/home?q=水底')
  await button('播放 小猫歌').click()
  await toast('无法播放《小猫歌》：需要会员，或暂无版权')
  await until2('skipped', async () => await title() === '夜里的灯')
  assert.equal(asked('url'), 1)
  await button('下一首').click()
  await toast('无法播放《晚一点再睡》')
  assert.equal(asked('url'), 2)
  await until2('skipped again', async () => await title() === '第三次日落')
  await button('暂停').click()
  music.status = 500
  await go('music/home?q=海月')
  await find('[role=alert]').getByText('无法连接音乐服务').waitFor()
  // 忙不過來時會自己再試，不用使用者按。
  Object.assign(music, { status: 200, busy: 2 })
  await button('重试').click()
  await row('月亮掉进水底').waitFor()
}
async function favourites() {
  await row('月亮掉进水底').getByRole('button', { name: '收藏', exact: true }).click()
  await row('四月').getByRole('button', { name: '添加到收藏夹' }).click()
  await sheet.locator('[data-act=new]').click()
  await sheet.getByRole('textbox').fill('下班路上')
  await button('保存').click()
  await toast('已添加到「下班路上」')
  await go('music/library')
  await row('收藏的歌曲').getByText('1 首').waitFor()
  await row('下班路上').getByRole('link').click()
  await row('四月').waitFor()
  await row('四月').getByRole('button', { name: /更多选项/ }).click()
  await sheet.locator('[data-act=take]').click()
  await page.getByText('暂无歌曲').waitFor()
  await button('列表设置').click()
  await sheet.locator('[data-act=rename]').click()
  await sheet.getByRole('textbox').fill('回家')
  await button('保存').click()
  await find('.hero, [data-part=card]').getByText('回家').waitFor()
  await button('列表设置').click()
  await sheet.locator('[data-act=remove]').click()
  await sure()
  await find('[data-screen=music-library]').waitFor()
  await until2('removed', async () => await row('回家').count() === 0)
}
/** 貼連結匯入：不用登入。短網址要自己的伺服器。 */
async function importLink() {
  await page.getByRole('tab', { name: '歌单' }).click()
  await find('[data-act=import]').click()
  await sheet.getByRole('textbox').fill('https://163cn.tv/abc')
  await button('导入').click()
  await sheet.getByText('无法读取短链接').waitFor()
  await sheet.getByRole('textbox').fill('分享歌单: 小鱼喜欢的音乐 https://y.music.163.com/m/playlist?id=1001&userid=42 (来自@网易云音乐)')
  await button('导入').click()
  await toast('已导入「小鱼喜欢的音乐」')
  await row('小鱼喜欢的音乐').getByText('150 首').waitFor()
  await row('小鱼喜欢的音乐').getByRole('link').click()
  await row('月亮掉进水底').waitFor()
  assert.equal(await find('[data-screen=music-collection] [data-part=list-row]').count(), 60)
  await row('第 60 首').scrollIntoViewIfNeeded()
  await row('第 120 首').waitFor()
  const before = asked('playlist')
  await page.reload()
  await row('月亮掉进水底').waitFor()
  assert.equal(asked('playlist'), before)
}
async function files() {
  await go('music/collection?id=files')
  await find('input[type=file]').setInputFiles([wavFile('海月 - 我录的歌.wav'), { name: 'x.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('not music') }])
  await toast('1 个文件无法添加：格式不支持')
  await row('我录的歌').getByText('海月').waitFor()
  await button('播放 我录的歌').click()
  await until2('file plays', async () => await row('我录的歌').locator('.live').count() === 1)
  await row('我录的歌').getByRole('button', { name: /更多选项/ }).click()
  assert.equal(await sheet.locator('[data-act=share]').count(), 0)
  await sheet.locator('[data-act=delete-file]').click()
  await sure()
  await page.getByText('暂无歌曲').waitFor()
}
/** 沒有伺服器時登入會說明；填好、測試、看搭建步驟。 */
async function server() {
  await playlists()
  await find('[data-act=login]').click()
  await sheet.getByText('登录需要自己的服务器').waitFor()
  await sheet.getByRole('link', { name: '前往设置' }).click()
  await find('[data-source=server]').click()
  await find('[data-act=guide]').click()
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await sheet.locator('[data-act=copy-code]').click()
  await toast('已复制代码')
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /export default \{\s+async fetch\(request\)/)
  await page.keyboard.press('Escape')
  const field = page.getByRole('textbox', { name: '服务器地址' })
  await field.fill('abc')
  await find('[data-act=test]').click()
  await page.getByText('请输入正确的网址').waitFor()
  await field.fill('music.test/')
  await find('[data-act=test]').click()
  await page.getByText('连接成功').waitFor()
  assert.equal(await field.inputValue(), SERVER)
}
async function scan() {
  music.risk = true
  await find('[data-act=login]').click()
  await sheet.getByText('触发安全验证').waitFor()
  music.risk = false
  await sheet.locator('[data-act=again]').click()
  await sheet.getByAltText('登录二维码').waitFor()
  await sheet.getByText('使用网易云音乐 App 扫描二维码').waitFor()
  music.qr = 802
  await sheet.getByText('已扫描').waitFor()
  music.qr = 800
  await sheet.getByText('二维码已过期').waitFor()
  music.qr = 801
  await sheet.locator('[data-act=again]').click()
  await sheet.getByText('使用网易云音乐 App 扫描二维码').waitFor()
  music.qr = 803
  await toast('已登录：小鱼')
  // 登入資訊不能出現在網址裡。
  assert.equal(music.asked.some((x) => x.url?.includes('MUSIC_U') || x.url?.includes(music.logged)), false)
}
/** 登入後：喜歡的、建立的、收藏的歌單都在。 */
async function account() {
  await playlists()
  for (const role of ['我喜欢的音乐', '我创建的歌单', '我收藏的歌单']) await page.getByRole('heading', { name: role }).waitFor()
  await row('小鱼喜欢的音乐').getByRole('link').click()
  await row('月亮掉进水底').waitFor()
  await page.getByText('歌曲 · 150').waitFor()
  await go('music/home?q=水底')
  await button('播放 夜里的灯').click()
  await find('[data-screen=music-player]').getByText('试听', { exact: true }).waitFor()
  await button('暂停').click()
  await go('music/home?q=水底')
  await page.getByRole('heading', { name: '专辑' }).waitFor()
  await page.getByRole('link', { name: /水底电台/ }).click()
  await page.getByText('歌曲 · 9').waitFor()
  await find('[data-act=keep]').click()
  await toast('已保存到歌单')
  await playlists()
  await find('[data-act=import]').click()
  await sheet.getByRole('textbox').fill('https://163cn.tv/abc')
  await button('导入').click()
  await toast('已导入「下雨天听的歌」')
}
async function leave() {
  await go('music/source')
  await button('退出登录').click()
  await sure()
  await page.getByText('未登录').waitFor()
  assert.equal(asked('/logout'), 1)
  await playlists()
  await page.getByRole('heading', { name: '导入的歌单' }).waitFor()
  assert.equal(await page.getByRole('heading', { name: '我喜欢的音乐' }).count(), 0)
  await row('水底电台').waitFor()
  await find('[data-act=login]').click()
  await button('手机号').click()
  await sheet.getByLabel('手机号', { exact: true }).last().fill('138 0013 8000')
  await sheet.locator('[data-act=send-code]').click()
  await toast('验证码已发送')
  await sheet.getByLabel('短信验证码').fill('9999')
  await sheet.locator('[type=submit]').click()
  await sheet.getByText('验证码错误或已过期').waitFor()
  // 桌面版的管道被擋時，伺服器會自己換網頁版的。
  music.blockDesktop = true
  await sheet.getByLabel('短信验证码').fill('1234')
  await sheet.locator('[type=submit]').click()
  await toast('已登录：小鱼')
  music.blockDesktop = false
  await sheet.waitFor({ state: 'detached' })
  await go('music/source')
  await button('退出登录').click()
  await sure()
  await find('[data-act=login]').click()
  await button('Cookie').click()
  await sheet.locator('input').fill('错的')
  await sheet.locator('[type=submit]').click()
  await sheet.getByText('未找到 MUSIC_U').waitFor()
  await sheet.locator('input').fill(`os=pc; MUSIC_U=${music.logged}; __csrf=abc; other=1`)
  await sheet.locator('[type=submit]').click()
  await toast('已登录：小鱼')
  const kept = await page.evaluate(() => localStorage.getItem('baby:music.login'))
  assert.equal(JSON.parse(kept).cookie, `MUSIC_U=${music.logged}; __csrf=abc`)
}
/** 一起聽：角色知道正在一起聽什麼，時間會累計。 */
async function together() {
  await setApi()
  await go('music/home?q=水底')
  await button('播放 水底').click()
  await until2('playing', async () => await place() > 0)
  await button('一起听').click()
  const card = find('[data-part=together]')
  await card.locator('[data-role=companion]').click()
  await find('[data-person=c1]').click()
  await until2('clock', async () => /0[2-9]$/.test(await card.locator('.clock').innerText()))
  await card.getByRole('button', { name: '关闭' }).click()
  await go('chat/room?id=him')
  answer.text = '这首好听。'
  await say('你觉得呢')
  await until('这首好听。')
  assert.match(systemOf(sent.at(-1)), /正在和你一起听：《水底》— 海月/)
  await go('music/player')
  await button('一起听').click()
  await card.getByRole('button', { name: '结束一起听' }).click()
  await go('music/home?q=水底')
  await find('.cats').getByText('一起听').click()
  await row('水底').waitFor()
}
await runSteps([search, controls, cannotPlay, favourites, importLink, files, server, scan, account, leave, together], 'music check passed')
