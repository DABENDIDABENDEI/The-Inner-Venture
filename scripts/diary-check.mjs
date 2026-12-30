// 檢查交換日記：node scripts/diary-check.mjs http://localhost:5199/ （用假 API，不需要金鑰）
import { openWithFakeApi } from './fake-api.mjs'

const base = process.argv[2] ?? 'http://localhost:5199/'
const { page, sent, answer, find, go, systemOf, setApi, runSteps } = await openWithFakeApi(base)
await page.clock.install({ time: new Date('2027-01-05T20:00:00') })
const button = (name) => page.getByRole('button', { name, exact: true })
const his = { title: '下雨也写', cover: 'wine', front: 'cat', look: { paper: 'grid', tape: 'mint', hand: 'neat', ink: 'berry' }, weather: '小雨', mood: '还行', stickers: ['coffee'], text: '你写的我看了两遍。\\n~~三遍。~~', notes: [{ quote: '白色的桔梗', text: '是我放的' }], tucked: '周末有空吗', say: '写好了，自己翻' }
/** 現在翻到的那一頁停好了沒。 */
const settled = () => page.waitForFunction(() => { const el = document.querySelector('[data-part=pager]'); return el && Math.abs(el.scrollLeft / el.clientWidth - Math.round(el.scrollLeft / el.clientWidth)) < 0.01 })
const leaf = () => find('.leaf:not([inert]):not(.front)')

async function sample() {
  await go('diary/home'); await setApi()
  await find('[data-book=c1][data-unread]').or(find('[data-book=c1]')).first().click()
  await find('[data-part=pager]').waitFor()
  await leaf().getByText('桔梗买到了').waitFor()
  await leaf().locator('[data-part=tucked]').click()
  await leaf().getByText('明天早上看一下门口。').waitFor()
  await button('上一页').click(); await leaf().getByText('下次一人一只耳机。').waitFor(); await settled()
  await button('上一页').click(); await button('上一页').click(); await find('.where').getByText('封面').waitFor(); await settled()
  await page.keyboard.press('Escape')
}
async function start() {
  await go('diary/home')
  await button('新建日记本').first().click()
  await find('[data-person=c2]').click()
  await find('[data-screen=diary-book] .front').waitFor()
  await button('下一页').click(); await settled()
  await find('[data-act=write]').click()
  await page.getByLabel('日记内容').fill('今天门口有一束白色的桔梗。\n==很开心。==')
  await page.getByLabel('心情', { exact: true }).fill('开心')
  await find('[data-act=pen]').click(); await page.getByRole('radio', { name: '圆润' }).click(); await page.keyboard.press('Escape')
  await find('[data-act=extras]').click(); await button('猫').click(); await page.getByLabel('夹一张纸条').fill('谢谢'); await find('[role=dialog]').getByRole('button', { name: '完成' }).click()
  // 沒存就走會問。
  await find('[data-back]').click(); await find('[role=alertdialog]').getByRole('button', { name: '继续编辑' }).click()
  await find('[data-act=save]').click()
  await find('[data-part=pager]').waitFor()
  await leaf().getByText('很开心。').waitFor()
}
async function edit() {
  await find('[data-act=edit]').click()
  if (!(await page.getByLabel('日记内容').inputValue()).startsWith('今天门口')) throw new Error('打開編輯時沒有帶出原本的內容')
  await page.getByLabel('心情', { exact: true }).fill('很好')
  await find('[data-act=save]').click()
  await leaf().getByText('很好').waitFor()
}
/** 交給他：設成一小時內，時間到才寫；寫好在聊天裡說，附上卡片。 */
async function handOver() {
  answer.text = () => JSON.stringify(his).replaceAll('\\\\n', '\\n')
  await button('下一页').click(); await settled()
  await find('[data-act=hand]').click()
  await find('[data-holder=him]').getByText('日记本在小林那里').waitFor()
  const before = sent.length
  await page.clock.fastForward(5 * 60_000); await page.clock.runFor(40_000)
  if (sent.length !== before) throw new Error('還沒到時間就寫了')
  await page.clock.fastForward(45 * 60_000); await page.clock.runFor(40_000)
  await find('[data-page]').getByText('你写的我看了两遍。').waitFor({ state: 'attached' })
  if (sent.length !== before + 1) throw new Error(`寫一頁應該問一次 API，實際 ${sent.length - before} 次`)
  const asked = JSON.stringify(sent.at(-1))
  for (const x of ['白色的桔梗', '谢谢', '很好', '第一次拿到这本日记']) if (!asked.includes(x)) throw new Error(`他沒看到「${x}」`)
}
async function read() {
  await go('diary/book?with=c2')
  await leaf().getByText('你写的我看了两遍。').waitFor()
  if (!(await leaf().locator('s').count())) throw new Error('劃掉的字沒有劃掉')
  if (await find('[data-screen=diary-book]').getByText('下雨也写').count() < 1) throw new Error('他起的名字沒有用上')
  await button('上一页').click()
  await leaf().getByText('是我放的').waitFor()
  if (!(await leaf().locator('.quote').getByText('白色的桔梗').count())) throw new Error('批註沒有對到原文')
}
async function note() {
  await button('下一页').click(); await settled()
  await find('[data-act=note]').click()
  await page.getByRole('radio', { name: '你写的我看了两遍。' }).click()
  await find('[data-set=note]').getByLabel('内容').fill('我知道')
  await button('写上去').click()
  await leaf().locator('.side').getByText('我知道').waitFor()
}
async function inChat() {
  const n = sent.length
  answer.text = () => '看到了？'
  await find('[data-act=talk]').click()
  await find('.log').getByText('看到了？').waitFor()
  const system = systemOf(sent[n])
  if (!system.includes('交换日记')) throw new Error('聊天時他不知道日記的內容')
  if (!system.includes('不能写')) throw new Error('聊天時他不知道日記本在誰那裡')
  await find('.log').getByText('写好了，自己翻').waitFor()
}
/** 他在聊天裡自己寫：日記本在你這裡時寫不進去，交給他以後可以。 */
async function writeInChat() {
  await go('diary/book?with=c2')
  await find('[data-part=pager]').waitFor()
  await button('日记本设置').click(); await page.getByRole('button', { name: '第二天' }).click(); await page.keyboard.press('Escape')
  for (let i = 0; i < 4; i++) if (await button('下一页').isEnabled()) { await button('下一页').click(); await settled() }
  await find('[data-act=hand]').click()
  await find('[data-holder=him]').waitFor()
  await go('chat/home'); await find('[data-screen=chat-list]').waitFor()
  await page.getByText('小林').first().click()
  answer.text = () => '我写完了。\n<diary>在聊天的时候写的一页。</diary>'
  await find('form textarea').fill('写了吗'); await find('form [type=submit]').click()
  await find('.log').getByText('我写完了。').waitFor()
  await find('.log .card').filter({ hasText: '交换日记 第 3 页' }).getByRole('link', { name: '打开' }).click()
  await leaf().getByText('在聊天的时候写的一页。').waitFor()
}
async function removeBook() {
  await button('日记本设置').click()
  await button('删除整本日记').click(); await find('[role=alertdialog]').getByRole('button', { name: '确定' }).click()
  // 刪掉以後退回前一個還在的畫面，不會停在空的日記本。
  await find('[data-screen=diary-book]').waitFor({ state: 'detached' })
  await go('diary/home'); await find('[data-book=c1]').waitFor()
  if (await find('[data-book=c2]').count()) throw new Error('整本刪掉了還在')
}
await runSteps([sample, start, edit, handOver, read, note, inChat, writeInChat, removeBook], 'diary ok')
