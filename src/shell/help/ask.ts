// 把問題、相關的幫助內容和自檢結果組成要送給 AI 的訊息，再讀懂它的回答。
import type { AiMessage } from '@/core/ai'
import { currentLocale, i18n } from '@/core/i18n'
import { estimateTokens } from '@/core/prompt'
import { searchFaq, topicsIn, type Topic } from './topics'

export interface Turn { from: 'me' | 'help'; text: string }
export interface Question { text: string; before: Turn[]; page?: string; problems: string[]; budget: number }

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`shell.help.prompt.${key}`, args)
const LANGUAGES = { 'zh-CN': '简体中文', 'zh-TW': '繁體中文', en: 'English' }
const FAQS = 14
/** 找到的比這少，可能是問法對不上，就把整份說明都帶上。 */
const ENOUGH = 3
const TURNS = 6
const LONG = 600

const block = (topic: Topic, ids: Set<string>): string => [
  `## ${topic.name}`, ...topic.tips.map((x) => `- ${x}`),
  ...topic.faq.filter((f) => ids.has(`${topic.id}/${f.id}`)).map((f) => `${f.q}\n${f.a}`),
].join('\n')

/** limit：帶幾題常見問題。每個功能的介紹一定全帶，AI 才知道有什麼、沒有什麼。 */
function material({ text, before, page, problems }: Question, limit: number): string {
  const topics = topicsIn()
  // 追問常常只有一句「還是不行」，連上一個問題一起找。
  const asked = [before.filter((x) => x.from === 'me').at(-1)?.text ?? '', text].join(' ')
  const found = [...searchFaq(text, { limit, page }), ...searchFaq(asked, { limit: limit / 2, page })]
  const all = found.length < ENOUGH && limit === FAQS
  const ids = new Set((all ? topics.flatMap((x) => x.faq) : found).map((f) => `${f.topic}/${f.id}`))
  const always = topics.find((x) => x.id === 'about')?.faq.map((f) => `about/${f.id}`) ?? []
  always.forEach((id) => ids.add(id))
  const wanted = topics.filter((x) => all || x.id === page || x.id === 'about' || found.some((f) => f.topic === x.id))
  const from = topics.find((x) => x.id === page)
  return [
    t('topics'), ...topics.map((x) => `${x.to ? x.id : '-'}｜${x.name}：${x.intro}`), '',
    t('details'), ...wanted.map((x) => block(x, ids)), '',
    t('state'), ...(problems.length ? problems.map((p) => `- ${p}`) : [t('quiet')]),
    ...(from ? ['', t('page', { name: from.name })] : []),
  ].join('\n')
}

export function buildMessages(question: Question): AiMessage[] {
  const rules = t('system', { language: LANGUAGES[currentLocale()] })
  let limit = FAQS
  let system = `${rules}\n\n${material(question, limit)}`
  // 上下文很短的模型：少帶幾題。
  while (limit > 2 && estimateTokens(system) > question.budget) system = `${rules}\n\n${material(question, limit = Math.floor(limit / 2))}`
  const history = question.before.slice(-TURNS).map((x): AiMessage => ({ role: x.from === 'me' ? 'user' : 'assistant', content: x.text.slice(0, LONG) }))
  return [{ role: 'system', content: system }, ...history, { role: 'user', content: question.text }]
}

/** 拿掉 Markdown 符號，把 [[代號]] 換成可以去的頁面；認不得的代號丟掉。還在寫的時候，寫到一半的 [[ 先不顯示。 */
export function readAnswer(raw: string): { text: string; pages: string[] } {
  const known = new Map(topicsIn().filter((x) => x.to).map((x) => [x.id, x]))
  const pages = [...raw.matchAll(/\[\[\s*([\w-]+)\s*\]\]/g)].map((m) => m[1]).filter((id) => known.has(id))
  const text = raw.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').replace(/\[\[[^\]\n]*(\]\]?|$)/gm, '').replace(/\*\*|^#+ /gm, '').replace(/^\* /gm, '- ').replace(/\n{3,}/g, '\n\n').trim()
  return { text, pages: [...new Set(pages)].slice(0, 2) }
}
