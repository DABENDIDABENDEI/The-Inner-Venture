// 檢查鎖屏：通知、點通知進對話、密碼（設定、輸錯、等待、忘記、更改、移除）、重新鎖上、鎖著接電話、圖示數字、系統通知。
// node scripts/lock-check.mjs http://localhost:5199/ （用假 API，不需要金鑰）
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'

const base = process.argv[2] ?? 'http://localhost:5199/'
const { page, answer, find, setApi, runSteps } = await openWithFakeApi(base)
await page.clock.install({ time: new Date('2027-01-05T14:00:00') })
// 假的系統通知：記下發了什麼。
await page.addInitScript(() => {
  if (sessionStorage.getItem('lock')) localStorage.setItem('baby:lock.enabled', 'true')
  window.sentNotes = []
  window.Notification = class { static permission = 'granted'; static requestPermission = async () => 'granted'; constructor(title, o) { window.sentNotes.push({ title, body: o.body }) } close() {} }
  Object.defineProperty(navigator.serviceWorker, 'register', { value: async () => { throw new Error('off') } })
})
const lock = () => find('[data-part=lock-screen]')
const locked = () => lock().waitFor()
const opened = () => lock().waitFor({ state: 'detached' })
const swipe = async () => { await page.mouse.move(195, 700); await page.mouse.down(); await page.mouse.move(195, 400, { steps: 6 }); await page.mouse.up() }
const type = async (where, code) => { for (const k of code) await find(where).getByRole('button', { name: k, exact: true }).click(); await page.waitForTimeout(500) }
const hide = (on) => page.evaluate((v) => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }, on)
/** 鎖屏的時間到了沒，用假的時鐘往前走。 */
const later = async (ms) => { await page.clock.setSystemTime(await page.evaluate((n) => Date.now() + n, ms)); await page.clock.runFor(1500) }
const setting = async () => { await page.goto(`${base}#/settings/lock`); await find('[data-screen="settings-lock"]').waitFor() }

async function notices() {
  await page.goto(base); await setApi()
  await page.evaluate(() => { sessionStorage.setItem('lock', '1') }); await page.reload(); await locked()
  const his = find('[data-part=lock-notice][data-key="chat/him"]')
  await his.getByText('今晚要不要一起听歌').waitFor()
  await his.click(); await opened()
  await find('.log').getByText('今晚要不要一起听歌').first().waitFor()
  // 看過的不再算：原本 5 則，他那段看過了。
  await page.goto(`${base}#/`); await find('[data-app="app:chat"] [data-part=badge]').getByText('4', { exact: true }).first().waitFor()
}
async function code() {
  await setting(); await find('[data-act=set-code]').click()
  await type('[data-part=sheet]', '2580')
  await type('[data-part=sheet]', '1111')
  await find('[data-part=sheet]').getByText('两次输入不一致，请重新设置').waitFor()
  await type('[data-part=sheet]', '2580'); await type('[data-part=sheet]', '2580')
  await find('[data-part=sheet]').waitFor({ state: 'detached' })
  assert.ok(!JSON.stringify(await page.evaluate(() => ({ ...localStorage }))).includes('2580'), '不能直接存密碼')
  await page.getByLabel('密码提示').fill('中间那排')
  await page.reload(); await locked()
  await swipe(); await find('[data-part=lock-code]').waitFor()
  await type('[data-part=lock-code]', '1234')
  await find('[data-part=lock-code]').getByText('提示：中间那排').waitFor()
  await page.keyboard.type('2580'); await opened()
}
async function wrong() {
  await page.reload(); await locked(); await swipe(); await find('[data-part=lock-code]').waitFor()
  for (let i = 0; i < 5; i++) await type('[data-part=lock-code]', '0000')
  await find('[data-part=lock-code]').getByText('密码错误次数过多').waitFor()
  assert.ok(await find('[data-part=lock-code]').getByRole('button', { name: '1', exact: true }).isDisabled())
  // 重新打開也要等。
  await page.reload(); await locked(); await swipe(); await find('[data-part=lock-code]').getByText('密码错误次数过多').waitFor()
  await later(31_000)
  await find('[data-part=lock-code]').getByText('输入密码').waitFor()
  await type('[data-part=lock-code]', '2580'); await opened()
}
/** 從通知進去也要先輸入密碼，輸入完直接到那段對話。 */
async function through() {
  await page.evaluate(async () => { const { default: repo } = await import('/src/features/chat/data/mock.ts'); await repo.add('lin', [{ from: 'them', text: '在吗在吗', turn: 'z' }], { unread: 1 }) })
  await hide(true); await later(6 * 60_000); await hide(false); await locked()
  await find('[data-key="chat/lin"]').click(); await find('[data-part=lock-code]').waitFor()
  await type('[data-part=lock-code]', '2580'); await opened()
  await find('.log').getByText('在吗在吗').waitFor()
  await hide(true); await later(60_000); await hide(false)
  assert.equal(await lock().count(), 0, '離開不久不用重新鎖上')
}
/** 鎖著也能接電話，講完就再鎖上。 */
async function call() {
  await hide(true); await later(6 * 60_000); await hide(false); await locked()
  await page.evaluate(async () => { const { ring } = await import('/src/features/chat/logic/call/session.ts'); await ring('lin') })
  answer.text = '喂？'
  await find('[data-act=accept]').click(); await opened()
  await find('[data-screen=chat-call]').waitFor()
  await find('[data-screen=chat-call]').locator('[data-act=hangup]').click()
  await locked()
  await swipe(); await type('[data-part=lock-code]', '2580'); await opened()
}
/** 在背景收到新訊息：發系統通知；設定不顯示內容時不寫內容。 */
async function system() {
  await setting(); await page.getByRole('switch', { name: '系统通知' }).click()
  const say = async (text) => {
    await hide(true)
    await page.evaluate(async (s) => { const { default: repo } = await import('/src/features/chat/data/mock.ts'); await repo.add('cat', [{ from: 'them', text: s, turn: s }], { unread: 1 }) }, text)
    await page.clock.runFor(1000); await page.waitForTimeout(300)
    const list = await page.evaluate(() => window.sentNotes.splice(0)); await hide(false); return list
  }
  await say('一'); assert.deepEqual(await say('喵。'), [{ title: '暹罗', body: '喵。' }])
  await page.getByRole('button', { name: '仅名称' }).click()
  assert.deepEqual(await say('秘密'), [{ title: '暹罗', body: '新消息' }])
}
async function forgot() {
  await page.reload(); await locked(); await find('[data-key="chat/cat"]').getByText('新消息').waitFor()
  await swipe(); await find('[data-act=forgot]').click(); await find('[data-act=ask-reset]').click()
  assert.equal(await find('[data-act=remove-code]').count(), 0)
  await later(24 * 3600_000 + 1000); await find('[data-act=remove-code]').click(); await opened()
  await page.reload(); await locked(); await swipe(); await opened()
  await setting(); await find('[data-act=set-code]').getByText('未开启').waitFor()
  await page.getByRole('switch', { name: '锁屏', exact: true }).click()
  await page.evaluate(() => sessionStorage.removeItem('lock')); await page.reload(); await find('[data-screen="settings-lock"]').waitFor()
  assert.equal(await lock().count(), 0)
}
await runSteps([notices, code, wrong, through, call, system, forgot], 'Lock notices, code, waiting, relock, calls while locked, system notices and forgotten code passed')
