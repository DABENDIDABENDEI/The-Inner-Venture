// 檢查信件：node scripts/letters-check.mjs http://localhost:5199/ （用假 API，不需要金鑰）
import { openWithFakeApi } from './fake-api.mjs'

const base = process.argv[2] ?? 'http://localhost:5199/'
const { page, sent, answer, find, go, systemOf, setApi, runSteps } = await openWithFakeApi(base)
await page.clock.install({ time: new Date('2027-01-05T20:00:00') })
const HOUR = 3_600_000
const letter = (patch = {}) => JSON.stringify({ title: '下雪之前', body: '小猫：\n等你收到的时候大概已经下雪了。\n小林', paper: 'aged', tape: 'mint', envelope: 'sky', stamp: 'cat', hand: 'round', ink: 'brown', say: '信应该到了吧', hours: 2, ...patch })
/** 跳到那麼久以後，再走一下讓背後的檢查跑過。 */
const later = async (ms) => { await page.clock.fastForward(ms); await page.clock.runFor(35_000) }
const tab = (name) => page.getByRole('tab', { name }).click()

async function open() {
  await go('letters/home'); await setApi()
  await find('[data-letter=l1][data-new]').click()
  await find('[data-part=envelope]').click()
  await find('[data-part=envelope][data-stage=back]').waitFor()
  await page.clock.runFor(3000)
  await find('[data-part=paper]').getByText('展信好。').waitFor()
  await find('[data-back]').click()
  await find('[data-letter=l1]:not([data-new])').getByText('给收到信的你').waitFor()
}
/** 寫給角色：草稿留著；到時間送達，他過一陣子回信，回信也要到時間才看得到。 */
async function write() {
  await find('[data-act=write]').click()
  await page.getByLabel('信件内容').fill('最近好吗？')
  await page.getByLabel('标题').fill('你好')
  await page.reload(); await page.getByLabel('信件内容').waitFor()
  if (await page.getByLabel('信件内容').inputValue() !== '最近好吗？') throw new Error('草稿沒有留著')
  await find('[data-act=to]').click(); await find('[data-person=c2]').click()
  await find('[data-act=look]').click(); await find('[data-set=look]').getByRole('radio', { name: '浅粉' }).click(); await page.keyboard.press('Escape')
  await find('[data-act=next]').click(); await find('[data-when=soon]').click(); await find('[data-act=send]').click()
  await find('[data-screen=letters-home]').waitFor()
  await tab('寄出的'); await find('.one[data-way]').getByText('1 小时后送达').waitFor()
}
async function answered() {
  answer.text = () => letter()
  const before = sent.length
  await later(HOUR)
  await find('.one:not([data-way])').getByText('你好').waitFor()
  if (sent.length !== before) throw new Error('剛送到就回信了')
  await later(HOUR / 2)
  await tab('收到的'); await find('.one[data-way]').getByText('小林的来信').waitFor()
  if (sent.length !== before + 1 || !JSON.stringify(sent.at(-1)).includes('最近好吗')) throw new Error('回信應該問一次 API，並看過你的信')
  await find('.one[data-way]').click()
  await find('[data-screen=letters-letter]').getByText('小时后送达').waitFor()
  if (await page.getByText('下雪').count()) throw new Error('還沒送到就看得到內容')
  await later(2 * HOUR)
  await find('[data-part=envelope]').click(); await page.clock.runFor(3000)
  await find('[data-part=paper]').getByText('大概已经下雪了').waitFor()
}
/** 送到時他在聊天裡說；聊天時他知道信的內容。 */
async function inChat() {
  const n = sent.length
  answer.text = () => '你看完了？'
  await find('[data-act=talk]').click()
  await find('.log').getByText('你看完了？').waitFor()
  await find('.log').getByText('信应该到了吧').waitFor()
  if (!systemOf(sent[n]).includes('最近好吗')) throw new Error('聊天時他不記得你的信')
  answer.text = () => '等着收信。\n<letter>3天后｜生日快乐\n小猫：\n又大一岁。\n小林</letter>'
  await find('form textarea').fill('我快生日了'); await find('form [type=submit]').click()
  await find('.log').getByText('等着收信。').waitFor()
  if (await find('.log').getByText('又大一岁').count()) throw new Error('信的內容不應該出現在聊天裡')
  await go('letters/home'); await find('.one[data-way]').getByText('3 天后送达').waitFor()
}
async function ask() {
  const n = sent.length
  answer.text = () => letter({ title: '第一次见面', body: '那天你迟到了。' })
  await find('[data-act=ask]').click()
  await find('[data-act=who]').click(); await find('[data-person=c3]').click()
  await page.getByLabel('想看的内容').fill('第一次见面')
  await find('[data-when=custom]').click()
  if (await find('[data-act=send]').isEnabled()) throw new Error('沒選日期不能寄')
  await find('[data-set=ask]').getByLabel('日期').fill('2027-01-06'); await find('[data-act=send]').click()
  await find('[data-set=ask]').waitFor({ state: 'detached' })
  if (sent.length !== n + 1 || !JSON.stringify(sent.at(-1)).includes('第一次见面')) throw new Error('他沒有收到想看的內容')
  if (await find('.one[data-way]').count() !== 2) throw new Error('請他寫的信沒有在路上')
}
/** 寫給未來的自己：送到以前打不開。 */
async function toSelf() {
  await find('[data-act=write]').click()
  await find('[data-act=to]').click(); await find('[data-person=me]').click()
  await page.getByLabel('信件内容').fill('明年的我好。')
  await find('[data-act=next]').click(); await find('[data-when=week]').click(); await find('[data-act=send]').click()
  await find('.one[data-way]').getByText('写给未来的信').waitFor()
  await find('.one[data-way]').filter({ hasText: '写给未来的信' }).click()
  await find('[data-screen=letters-letter] [role=status]').waitFor()
  if (await page.getByText('明年的我好').count()) throw new Error('還沒送到就看得到內容')
  await page.getByRole('button', { name: '删除' }).click(); await find('[role=alertdialog]').getByRole('button', { name: '确定' }).click()
  await find('[data-screen=letters-home]').waitFor()
  if (await find('.one').filter({ hasText: '写给未来的信' }).count()) throw new Error('刪掉了還在')
}
/** 現在回信：不用等。 */
async function replyNow() {
  answer.text = () => letter({ title: '马上回', body: '收到了。' })
  await find('[data-act=write]').click()
  await page.getByLabel('信件内容').fill('在吗')
  await find('[data-act=to]').click(); await find('[data-person=c2]').click()
  await find('[data-act=next]').click(); await find('[data-when=now]').click(); await find('[data-act=send]').click()
  await find('[data-screen=letters-home]').waitFor(); await tab('寄出的')
  await find('.one').first().click()
  await find('[data-act=now]').click()
  await find('[data-act=answer]').click()
  await find('[data-part=envelope]').click(); await page.clock.runFor(3000)
  await find('[data-part=paper]').getByText('收到了。').waitFor()
}
await runSteps([open, write, answered, inChat, ask, toSelf, replyNow], 'letters ok')
