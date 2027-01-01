// 幫助與自檢：問法不同也找得到對的說明、送給 AI 的資料有帶齊、回答裡的頁面代號認得出來、每種狀況判斷對。
import { beforeAll, describe, expect, it } from 'vitest'
import { DEFAULT_PARAMS, hideKey } from '@/core/ai'
import { installFeatures } from '@/core/feature'
import { registerMessages, setLocale } from '@/core/i18n'
import { FEATURES } from '@/features/registry'
import zhCN from '../locales/zh-CN.json'
import en from '../locales/en.json'
import zhTW from '../locales/zh-TW.json'
import { buildMessages, readAnswer, type Question } from '../help/ask'
import { judge, reasonOf, type CheckId, type Facts } from '../help/checks'
import { searchFaq, topicsIn } from '../help/topics'

beforeAll(async () => {
  registerMessages('zh-CN', zhCN)
  registerMessages('zh-TW', zhTW)
  registerMessages('en', en)
  await installFeatures(FEATURES)
  await setLocale('zh-TW')
})

const found = (q: string, page?: string): string[] => searchFaq(q, { limit: 3, page }).map((f) => `${f.topic}/${f.id}`)

describe('找說明', () => {
  it.each([
    ['為什麼角色都不回我', 'chat/noReply'], ['角色不回覆了', 'chat/noReply'], ['他忘記我們之前聊過的事', 'chat/memory'],
    ['回覆說到一半就斷掉', 'chat/cut'], ['怎麼把聊天記錄搬到新手機', 'backup/restore'], ['世界書沒有觸發', 'worldbook/unused'],
    ['音樂沒聲音', 'music/play'], ['怎么导入角色卡', 'character/add'], ['401', 'api/auth'], ['出現429', 'api/rate'], ['CORS 連不上', 'api/network'],
    ['要付錢嗎', 'about/cost'], ['字好小', 'settings/size'], ['深色模式', 'settings/dark'], ['换壁纸', 'beautify/wall'], ['手機密碼', 'his-phone/code'],
    ['白噪音沒聲音', 'pomodoro/noise'], ['沒有人留言', 'space/noComment'], ['怎麼悔棋', 'games/undo'], ['群聊', 'chat/group'], ['定位失敗', 'weather/locate'],
    ['會不會自動備份', 'backup/auto'], ['怎麼換氣泡', 'chat/look'], ['不想看到鎖屏', 'lock/off'], ['忘記鎖屏密碼', 'lock/forgot'], ['圖示不見了', 'home/back'],
  ])('%s', (q, id) => { expect(found(q)).toContain(id) })

  it('同樣的問法，從哪一頁來就先列那一頁的', () => {
    expect(found('怎麼拉黑', 'sms')[0]).toMatch(/^sms/)
    expect(found('怎麼封鎖', 'sms')[0]).toBe('sms/block')
  })
  it('不相關的問題不硬湊', () => {
    expect(found('今晚吃火鍋')).toEqual([])
    expect(found('？')).toEqual([])
  })
  it.each([
    ['why doesn’t he reply', 'chat/noReply'], ['The music has no sound', 'music/play'], ['how do I import a character card', 'character/add'],
    ['change wallpaper', 'beautify/wall'], ['forgot my passcode', 'lock/forgot'], ['does it cost money', 'about/cost'], ['401', 'api/auth'],
  ])('英文介面：%s', async (q, id) => {
    await setLocale('en')
    const faq = searchFaq(q, { limit: 3 })
    await setLocale('zh-TW')
    expect(faq.map((f) => `${f.topic}/${f.id}`)).toContain(id)
    expect(faq[0].q).not.toMatch(/[\u3400-\u9fff]/)
  })
  it('用目前的語言回答', () => { expect(searchFaq('角色没有回复')[0].q).toContain('回覆') })
})

const ask = (over: Partial<Question> = {}): string => buildMessages({ text: '世界書沒有觸發', before: [], problems: [], budget: 20_000, ...over })[0].content

describe('送給 AI 的資料', () => {
  it('每個功能都介紹到，相關的帶上完整說明，還沒有的功能也講明', () => {
    const text = ask()
    for (const topic of topicsIn()) expect(text).toContain(topic.intro)
    expect(text).toContain('使用範圍包含這個角色或對話')
    expect(text).toContain('多裝置即時同步')
    expect(text).toContain('worldbook｜世界書')
    expect(ask({ text: '角色沒有回覆怎麼辦' })).not.toContain('怎麼悔棋')
  })
  it('問法對不上時帶整份說明', () => { expect(ask({ text: '那個東西跑哪去了' })).toContain('怎麼悔棋') })
  it('帶上自檢結果和是從哪一頁來的', () => {
    const text = ask({ text: '這要怎麼處理', problems: ['API 配置：尚未設定'], page: 'calendar' })
    expect(text).toContain('- API 配置：尚未設定')
    expect(text).toContain('從這個頁面開啟幫助：日曆')
    expect(text).toContain('點擊日期查看當天')
  })
  it('追問時連上一個問題一起找，之前的對話照順序帶上', () => {
    const before = [{ from: 'me' as const, text: '世界書沒有觸發' }, { from: 'help' as const, text: '檢查範圍' }]
    const out = buildMessages({ text: '還是不行', before, problems: [], budget: 20_000 })
    expect(out[0].content).toContain('使用範圍包含這個角色或對話')
    expect(out.map((m) => m.role)).toEqual(['system', 'user', 'assistant', 'user'])
  })
  it('上下文短的模型少帶一點', () => { expect(ask({ text: '那個東西跑哪去了', budget: 3000 }).length).toBeLessThan(ask({ text: '那個東西跑哪去了' }).length) })
})

describe('讀回答', () => {
  it('代號變成按鈕，認不得的丟掉，去掉 Markdown', () => {
    expect(readAnswer('**開啟** 設定\n\n[[api]]\n[[nothing]]')).toEqual({ text: '開啟 設定', pages: ['api'] })
    expect(readAnswer('好 [[calendar]] [[sms]] [[chat]]').pages).toEqual(['calendar', 'sms'])
  })
  it('寫到一半的代號和思考過程不顯示', () => {
    expect(readAnswer('點擊「新增」\n[[cal').text).toBe('點擊「新增」')
    expect(readAnswer('<think>想一下').text).toBe('')
    expect(readAnswer('<think>想一下</think>好').text).toBe('好')
  })
})

const NOW = 1_800_000_000_000
const good: Facts = {
  profile: { name: '主要', model: 'm', params: { ...DEFAULT_PARAMS } }, ready: true, connection: { state: 'ok' }, okAt: NOW, failures: [], online: true,
  storage: { ok: true, used: '1 MB', quota: '1 GB', percent: 1 }, kept: true, lastBackup: NOW, localBackup: NOW, newer: false, off: [], errors: 0, now: NOW,
}
const state = (id: CheckId, over: Partial<Facts>): string => {
  const item = judge({ ...good, ...over }, { t: (key) => key, ago: () => '' }).find((i) => i.id === id)!
  return `${item.state} ${item.text}${item.go ? ` → ${item.go}` : ''}`
}
const params = (p: Partial<typeof DEFAULT_PARAMS>) => ({ profile: { ...good.profile!, params: { ...DEFAULT_PARAMS, ...p } } })

describe('自檢', () => {
  it('都正常', () => { expect(judge(good, { t: (k) => k, ago: () => '' }).every((i) => i.state === 'ok')).toBe(true) })
  it.each<[CheckId, Partial<Facts>, string]>([
    ['api', { profile: undefined, ready: false }, 'bad text.apiNone → setup'],
    ['api', { ready: false }, 'bad text.apiHalf → setup'],
    ['connection', { ready: false }, 'info text.connNone'],
    ['connection', { connection: { state: 'untested' } }, 'info text.connUntested → test'],
    ['connection', { connection: { state: 'failed', reason: 'auth' } }, 'bad text.connFail → retry'],
    ['requests', { failures: [{ at: NOW, kind: 'rate' }] }, 'bad text.reqFail → manage'],
    ['params', params({ maxTokens: 100 }), 'bad text.paramsShort → manage'],
    ['params', params({ contextLength: 4096 }), 'bad text.paramsTight → manage'],
    ['params', params({ maxTokens: 32_000 }), 'bad text.paramsBad → manage'],
    ['network', { online: false }, 'bad text.netOff'],
    ['storage', { storage: { ...good.storage, ok: false } }, 'bad text.storeBad'],
    ['storage', { storage: { ...good.storage, percent: 92 } }, 'bad text.storeTight → manage'],
    ['keep', { kept: false }, 'info text.keepNo'],
    ['backup', { lastBackup: 0, localBackup: 0 }, 'bad text.backupNever → backup'],
    ['backup', { lastBackup: NOW - 20 * 86_400_000, localBackup: 0 }, 'bad text.backupOld → backup'],
    ['backup', { lastBackup: 0 }, 'info text.backupLocal → backup'],
    ['backup', { backupProblem: { place: 'GitHub', reason: '' } }, 'bad text.backupFail → backup'],
    ['version', { newer: true }, 'bad text.versionNew → reload'],
    ['version', { newer: undefined }, 'info text.versionUnknown'],
    ['apps', { off: ['音樂'] }, 'info text.appsOff → store'],
    ['errors', { errors: 2 }, 'info text.errorsSome'],
  ])('%s %#', (id, over, want) => { expect(state(id, over)).toBe(want) })

  it('連線測試的錯誤分得出原因', () => {
    expect([new TypeError('Failed to fetch'), new Error('HTTP 401：no'), new Error('HTTP 429'), new Error('HTTP 404：model')].map(reasonOf)).toEqual(['network', 'auth', 'rate', 'http'])
  })
  it('錯誤訊息裡的密鑰會遮掉', () => {
    expect(hideKey('Incorrect API key provided: sk-abcDEF1234567890', 'sk-abcDEF1234567890')).not.toMatch(/abcDEF/)
    expect(hideKey('bad key my-own-secret', 'my-own-secret')).toBe('bad key ***')
    expect(hideKey('used sk-proj-aaaaBBBBcccc')).toBe('used sk***')
  })
})
