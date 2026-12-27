// 空間的整條路：沒有 API 也有人來、路人留言和角色接話、動靜、回路人、廣場、關注和不看、帶去聊天。不會連到真的服務。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'

const { page, sent, answer, find, go, say, systemOf, until, setApi, runSteps } = await openWithFakeApi(process.argv[2] ?? 'http://localhost:5173/')
const askOf = (body) => body.messages.at(-1).content
const textbox = () => page.getByRole('textbox', { name: '发布动态' })
/** 把時鐘往前撥，不用真的等路人慢慢來。 */
await page.addInitScript(() => { const real = Date.now; Date.now = () => real() + Number(localStorage.getItem('test-skew') ?? 0) })
const later = (minutes) => page.evaluate((n) => localStorage.setItem('test-skew', Number(localStorage.getItem('test-skew') ?? 0) + n * 60_000), minutes)
async function choose(...ids) {
  await find('.chip[aria-pressed]').first().waitFor()
  for (const chip of await find('.chip').all()) {
    const on = await chip.getAttribute('aria-pressed') === 'true'
    if (on !== ids.includes(await chip.getAttribute('data-person'))) await chip.click()
  }
}
const comments = find('.comments')
const mine = (text) => find('article[data-author=me]').filter({ hasText: text })

async function withoutApi() {
  await go('space/home')
  await find('button.compose').click()
  await textbox().fill('好累，今天一直下雨')
  await page.getByRole('button', { name: '背景' }).click()
  await page.getByRole('button', { name: '绿色', exact: true }).click()
  await page.getByRole('button', { name: '心情' }).click()
  await page.getByRole('button', { name: '难过' }).click()
  await page.getByRole('button', { name: '地点' }).click()
  await page.getByRole('textbox', { name: '地点' }).fill('窗边')
  await choose('passers', 'c1')
  await page.getByRole('button', { name: '发布', exact: true }).click()
  const post = mine('今天一直下雨')
  await post.locator('.paper[data-paper=mint]').waitFor()
  await post.getByText('难过').waitFor()
  await post.getByText('窗边').waitFor()
  await post.locator('.peek .line[data-author=him]').waitFor()
  await page.waitForTimeout(1600)
  await later(60)
  await post.locator('.peek .line[data-author=passer]').first().waitFor()
  await post.locator('[data-act=comment]').click()
  const lines = comments.locator('[data-author=passer] .c-text')
  await lines.nth(1).waitFor()
  const said = await lines.allInnerTexts()
  // 難過的時候只有安慰，沒有玩笑。
  assert.ok(said.every((x) => !/天天来|冰箱|三分钟/.test(x)))
}
async function photos() {
  await go('space/home')
  await page.reload()
  await find('button.compose').click()
  const shots = await Promise.all([0, 200, 400].map((y) => page.screenshot({ clip: { x: 0, y, width: 300, height: 200 + y / 4 } })))
  await find('input[type=file][multiple]').setInputFiles(shots.map((buffer, n) => ({ name: `${n}.png`, mimeType: 'image/png', buffer })))
  await find('.photos [data-part=photo]').nth(2).waitFor()
  await find('.photos .photo').first().click()
  assert.equal(await find('.photos [data-part=photo]').count(), 2)
  await textbox().fill('两张照片')
  await choose('c1')
  answer.text = '拍得真好。'
  const asked = sent.length
  await page.getByRole('button', { name: '发布', exact: true }).click()
  await mine('两张照片').getByText('拍得真好。').waitFor()
  assert.equal(sent.length - asked, 1)
  // 他真的看得到你的照片。
  assert.equal(askOf(sent.at(-1)).filter((x) => x.type === 'image_url').length, 2)
  await page.reload()
  const photo = mine('两张照片').locator('.media .one').first()
  const liked = mine('两张照片').locator('.like')
  // 點兩下是喜歡，再點兩下也不會取消。
  for (let i = 0; i < 2; i++) {
    await photo.dblclick()
    await liked.and(find('[aria-pressed=true]')).waitFor()
  }
  assert.equal(await page.getByRole('dialog').count(), 0)
  await photo.click()
  await page.getByRole('dialog', { name: '第 1 张图' }).getByRole('button', { name: '下一张' }).click()
  await page.getByRole('dialog', { name: '第 2 张图' }).waitFor()
  await page.keyboard.press('Escape')
}
async function crowd() {
  answer.text = (body) => {
    const ask = askOf(body)
    if (!ask.includes('2 到 5 个路人')) return ask.includes('云朵收藏家') && ask.includes('你回的是这一句') ? '你也听得到吗？' : '像你。'
    return `好的：${JSON.stringify({ comments: [{ name: '云朵收藏家', bio: '每天拍一朵', text: '这片海有声音', to: '暹罗' }, { name: '小林', bio: '', text: '冒充的', to: '' }, { name: '薄荷汽水不加冰', bio: '', text: '想去', to: '云朵收藏家' }], likes: 9, lookers: ['半夜的猫头鹰'] })}`
  }
  await find('button.compose').click()
  await textbox().fill('画了一片海')
  await choose('passers', 'c3')
  const asked = sent.length
  await page.getByRole('button', { name: '发布', exact: true }).click()
  await mine('画了一片海').getByText('像你。').waitFor()
  await mine('画了一片海').getByText(/正在输入/).waitFor({ timeout: 14_000 })
  await page.waitForTimeout(600)
  // 暹羅一次、路人一次、暹羅回路人一次。
  assert.equal(sent.length - asked, 3)
  assert.match(askOf(sent[asked + 1]), /不能用：.*暹罗/)
  assert.doesNotMatch(systemOf(sent[asked + 1]), /高冷/)
  await later(90)
  await find('.bell .badge').waitFor()
  await find('.bell').click()
  await page.getByRole('dialog', { name: '通知' }).getByText('云朵收藏家留言了你的动态').click()
  await comments.getByText('这片海有声音').waitFor()
  await comments.getByText('你也听得到吗？').waitFor()
  assert.equal(await page.getByText('冒充的').count(), 0)
  await comments.getByRole('button', { name: '回复云朵收藏家' }).click()
  answer.text = '听得到，很小声。'
  await say('真的吗')
  await comments.getByText('听得到，很小声。').waitFor()
  assert.match(systemOf(sent.at(-1)), /昵称「云朵收藏家」/)
  assert.match(askOf(sent.at(-1)), /真的吗/)
  await page.reload()
  // 回覆多了先收起來。
  await comments.getByRole('button', { name: /查看另外 \d 条回复/ }).click()
  await comments.getByText('听得到，很小声。').waitFor()
}
async function passer() {
  await comments.getByRole('link', { name: '查看云朵收藏家的主页' }).first().click()
  await page.getByText('每天拍一朵').waitFor()
  await find('[data-act=follow]').click()
  await find('[data-act=follow][aria-pressed=true]').waitFor()
  await go('space/home')
  await find('.people').getByText('云朵收藏家').click()
  await page.getByRole('button', { name: '拉黑' }).click()
  await find('[data-part=dialog]').getByRole('button', { name: '拉黑' }).click()
  await find('.people').waitFor()
  assert.equal(await find('.people').getByText('云朵收藏家').count(), 0)
  await go('space/home')
  await mine('画了一片海').locator('[data-act=comment]').click()
  await comments.getByText('想去').waitFor()
  assert.equal(await page.getByText('这片海有声音').count(), 0)
  // 留言抽屜裡點頭像也去得了他的主頁，返回還在原來的地方。
  await comments.locator('a[href*="person"]').first().click()
  await find('[data-screen=space-person]').waitFor()
  await page.goBack()
  await mine('画了一片海').waitFor()
}
async function square() {
  const names = ['周末修收音机', '云朵收藏家', '暹罗', '芒果核', '七楼没有电梯', '下雨收衣服']
  answer.text = (body) => (/公开广场/.test(systemOf(body))
    ? JSON.stringify({ posts: names.map((name, i) => ({ name, bio: '路过', topic: '日常', text: `第${i}件小事`, scene: i === 0 ? '夜里亮着灯的收音机' : '', likes: 30, comments: [] })) })
    : '喵。')
  await go('space/home?tab=square')
  await find('[data-act=liven]').click()
  await page.getByText('第0件小事').waitFor()
  await find('.cap').getByText('夜里亮着灯的收音机').waitFor()
  await page.getByText(/\d 条动态将陆续显示/).waitFor()
  // 角色也在逛，會在看得到的其中一則留言。
  await find('.peek .line[data-author=him]').filter({ hasText: '喵。' }).first().waitFor()
  await later(600)
  // 新的先數著，不會自己插進來把畫面往下推。
  const more = page.getByRole('button', { name: /条新动态/ })
  await more.waitFor()
  assert.equal(await page.getByText('第5件小事').count(), 0)
  await more.click()
  await page.getByText('第5件小事').waitFor()
  await find('.topics').getByRole('button', { name: '#求助' }).click()
  await page.getByText('第5件小事').waitFor({ state: 'detached' })
  await find('article').getByText('自习室').waitFor()
  await find('.topics').getByRole('button', { name: '#求助' }).click()
  assert.equal(await page.getByText('第1件小事').count(), 0)
  assert.equal(await page.getByText('第2件小事').count(), 0)
}
async function person() {
  await go('space/person?c=c2')
  answer.text = '写不出来，去便利店坐了一会儿。\n【图】桌上的关东煮和一叠稿纸'
  await find('[data-act=urge]').click()
  await find('article').getByText('写不出来').waitFor()
  await find('.cap').getByText('桌上的关东煮').waitFor()
  assert.match(systemOf(sent.at(-1)), /编剧|剧本/)
  await go('chat/room?id=lin')
  answer.text = '是啊。'
  await say('你刚刚去便利店？')
  await until('是啊。')
  assert.match(systemOf(sent.at(-1)), /小林最近在空间发的动态：\n「写不出来/)
  assert.match(systemOf(sent.at(-1)), /路人薄荷汽水不加冰留言：想去/)
}
async function share() {
  await go('space/home?tab=square')
  await find('article').filter({ hasText: '夜班第四天' }).getByRole('button', { name: '更多' }).click()
  await find('[data-act=share]').click()
  answer.text = '我也想喝热牛奶。'
  await find('[data-person=c3]').last().click()
  await until('我也想喝热牛奶。')
  assert.match(sent.at(-1).messages.map((m) => (typeof m.content === 'string' ? m.content : '')).join('\n'), /楼下的便利店发的：\n「夜班第四天/)
  await page.goBack()
  await find('article').first().waitFor()
}
async function home() {
  await go('space/home?tab=me')
  await find('.grid .tile').first().waitFor()
  await page.getByRole('radio', { name: '列表' }).click()
  await page.getByRole('button', { name: '编辑主页' }).click()
  await page.getByRole('textbox', { name: '签名' }).fill('海边见')
  await page.getByRole('button', { name: '封面 3' }).click()
  await page.getByRole('button', { name: '保存' }).click()
  await find('.sign').getByText('海边见').waitFor()
  await find('[data-stat=came]').click()
  await page.getByRole('dialog', { name: '访客' }).getByText('半夜的猫头鹰').waitFor()
  await page.keyboard.press('Escape')
  await find('.ava[data-role=me]').click()
  await page.getByRole('radio', { name: '画画的我' }).click()
  await page.getByText('已切换为「画画的我」').waitFor()
  assert.equal(await page.getByText('海边见').count(), 0)
  await mine('画了一片海').waitFor({ state: 'detached' })
  await find('.ava[data-role=me]').click()
  await page.getByRole('radio', { name: '小猫' }).first().click()
  await find('.sign').getByText('海边见').waitFor()
  await mine('两张照片').getByRole('button', { name: '更多' }).click()
  await find('[data-act=pin]').click()
  await find('.feed article').first().filter({ hasText: '两张照片' }).waitFor()
  await mine('两张照片').getByRole('button', { name: '更多' }).click()
  await find('[data-act=remove]').click()
  await find('[data-part=dialog]').getByRole('button', { name: '删除' }).click()
  await mine('两张照片').waitFor({ state: 'detached' })
}
async function broken() {
  answer.status = 500
  await go('space/home?tab=square')
  await page.reload()
  await find('[data-act=liven]').click()
  await page.getByText('获取失败，请稍后重试').waitFor()
  await find('[data-act=liven]:enabled').waitFor()
}
await runSteps([withoutApi, setApi, photos, crowd, passer, square, person, share, home, broken], 'Space posts, photos, passers, news, follow, block, square, share and home passed')
