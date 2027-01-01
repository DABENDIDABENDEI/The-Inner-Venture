// 英文介面：每個畫面都沒有漏翻的中文、重新整理後還是英文；送給 AI 的內容有請它用英文寫，角色照英文名稱做事也認得；下載失敗留在原本的語言。
// 用法：node scripts/english-check.mjs <網址>
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { openWithFakeApi } from './fake-api.mjs'

const base = process.argv[2] ?? 'http://localhost:5173/'
const { page, sent, answer, find, go, say, systemOf, until, setApi, runSteps } = await openWithFakeApi(base)
const json = (file) => JSON.parse(fs.readFileSync(file, 'utf8'))
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? flat(v, `${p}${k}.`) : [[p + k, v]]))
const useEnglish = () => page.addInitScript(() => localStorage.setItem('baby:locale', '"en"'))

/** 示範資料是中文的，剛好和介面用詞一樣的不算漏翻。 */
const samples = fs.globSync('src/features/*/data/*.ts').map((f) => fs.readFileSync(f, 'utf8')).join('\n')
/** 有翻成英文的那些中文句子；出現在畫面上就是漏接。 */
const dirs = ['src/core/i18n/locales', 'src/shell/locales', ...fs.readdirSync('src/features').map((f) => `src/features/${f}/locales`)].filter((d) => fs.existsSync(`${d}/en.json`))
const chinese = dirs.flatMap((d) => {
  const en = new Map(flat(json(`${d}/en.json`)))
  return flat(json(`${d}/zh-CN.json`)).filter(([k, v]) => en.has(k) && en.get(k) !== v && /[\u3400-\u9fff]/.test(v) && !v.includes('{') && v.length > 1 && !samples.includes(v) && !k.startsWith('shell.gallery.')).map(([, v]) => v)
})

async function fallback() {
  await page.goto(`${base}#/settings`)
  const pick = (name) => page.getByRole('button', { name, exact: true })
  await pick('English').waitFor()
  const english = /locales\/en\.json|\/en-[\w-]+\.js/
  await page.route(english, (route) => route.abort())
  await pick('English').click()
  await page.getByText('页面加载失败，请检查网络后重试').waitFor()
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'zh-CN')
  await page.unroute(english)
  await pick('English').click()
  await page.getByText('Interface size').waitFor()
}
async function screens() {
  await useEnglish()
  await page.reload()
  for (const hash of new Set(json('scripts/screens.json').map((s) => s.hash))) {
    if (hash.startsWith('/app/music/')) continue
    await page.goto(`${base}#${hash}`)
    await page.waitForSelector('[data-screen]:not([data-screen=pending])')
    await page.waitForTimeout(350)
    const shown = await page.evaluate(() => [...document.querySelectorAll('#app *')].flatMap((el) => [
      ...['aria-label', 'placeholder', 'title'].map((a) => el.getAttribute(a)), ...[...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()),
    ]).filter(Boolean))
    assert.deepEqual(shown.filter((x) => chinese.includes(x)), [], hash)
  }
}
async function replies() {
  await go('chat/room?id=him')
  answer.text = 'Home safe?\nGet some sleep.\n<feel>Happy</feel>\n<look>Plush｜Home</look>'
  await say('I am home')
  await until('Get some sleep.')
  const body = sent.at(-1)
  assert.match(systemOf(body), /natural, everyday English/)
  assert.match(systemOf(body), /安静、细心/)
  await page.waitForTimeout(600)
  const log = await find('.log').innerText()
  assert.match(log, /Plush/)
  assert.ok(!/[<>]|<look>/.test(log), log)
  assert.match(await page.evaluate(() => localStorage.getItem('baby:packs') ?? JSON.stringify({ ...localStorage })), /plush/)
}

await page.goto(base)
await setApi()
await runSteps([fallback, screens, replies], 'English check passed')
