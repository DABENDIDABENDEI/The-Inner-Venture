// 測試用：打開 app，攔截送往假 API 的請求。sent 是送出的內容，answer.text 是要回的話（也可以是照請求內容決定的函式，可以等一下再回）。
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)('playwright')

/** 兩格的小動圖：紅圈、藍圈輪流。 */
export const tinyGif = { name: 'move.gif', mimeType: 'image/gif', buffer: Buffer.from('R0lGODlhGAAYAIEAAAAAAP8AAAAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQJFAAAACwAAAAAGAAYAAAIZwABCBxIsKDBgwUDKFyIEOHChwwbCoRIMeLBihgDXIRokGLHhw5BEuTYkOREiyUtipR4UmFLjSxfyowJQORKljZRSszpkubKmyF7voQZVOjQokQHekxocmTGpRufGkXaNCZUmlgHBgQAIfkECRQAAAAsAAAAABgAGACBAAAAAAD/AAAAAAAACGcAAQgcSLCgwYMFAyhciBDhwocMGwqESDHiwYoYA1yEaJBix4cOQRLk2JDkRIslLYqUeFJhS40sX8qMCUDkSpY2UUrM6ZLmypshe76EGVTo0KJEB3pMaHJkxqUbnxpF2jQmVJpYBwYEADs=', 'base64') }
export async function openWithFakeApi(base) {
  // 系統沒設語言時，中文檔名會被換成 download。
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, env: { ...process.env, LC_ALL: 'C.UTF-8' } })
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    localStorage.setItem('baby:lock.enabled', 'false')
    localStorage.setItem('baby:locale', '"zh-CN"')
  })
  const sent = []
  const answer = { status: 200, text: '' }
  await page.route('https://fake.test/**', async (route) => {
    const asked = route.request().postDataJSON()
    sent.push(asked)
    const { status } = answer
    if (status !== 200) return route.fulfill({ status, body: '{"error":{"message":"no"}}' })
    const text = typeof answer.text === 'function' ? await answer.text(asked) : answer.text
    if (asked?.stream === false) return route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ choices: [{ message: { content: text } }] }) })
    const parts = text.match(/[\s\S]{1,6}/g) ?? []
    const body = [...parts.map((content) => ({ choices: [{ delta: { content } }] })), { choices: [{ delta: {}, finish_reason: 'stop' }] }]
      .map((d) => `data: ${JSON.stringify(d)}\n\n`).join('') + 'data: [DONE]\n\n'
    return route.fulfill({ status, contentType: 'text/event-stream', headers: { 'access-control-allow-origin': '*' }, body })
  })
  const find = (s) => page.locator(s)
  const go = async (path) => { await page.goto(`${base}#/app/${path}`); await page.waitForTimeout(150) }
  const say = async (text) => { await find('form textarea').fill(text); await find('form [type=submit]').click() }
  const systemOf = (body) => body.messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n')
  const until = (text) => find('.log').getByText(text, { exact: true }).first().waitFor()
  async function setApi() {
    await page.evaluate(() => {
      const params = { temperature: 1, useTemperature: true, maxTokens: 500, contextLength: 32768, topP: 1, useTopP: false, stream: true }
      localStorage.setItem('baby:api.profiles', JSON.stringify([{ id: 'p', name: 'fake', provider: 'custom', endpoint: 'https://fake.test/v1', apiKey: 'x', model: 'fake-1', params }]))
    })
    await page.reload()
  }
  /** 照順序跑，哪一步壞了就截圖並說是哪一步。 */
  async function runSteps(steps, done) {
    try {
      for (const step of steps) {
        try { await step() } catch (err) { await page.screenshot({ path: process.env.SHOT ?? 'check-failed.png' }); console.error(`failed at ${step.name}`); throw err }
      }
      if (errors.length) throw new Error(errors.join('\n'))
      console.log(done)
    } finally { await browser.close() }
  }
  return { page, sent, answer, find, go, say, systemOf, until, setApi, runSteps }
}
