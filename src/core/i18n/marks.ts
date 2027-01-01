// 程式把幾段字接成一句時用的標點：中文用全形，英文用半形。給 AI 看的內容固定用全形，不走這裡。
import { currentLocale } from './locale'

const ZH = { list: '、', comma: '，', semi: '；', colon: '：', quote: ['「', '」'], aside: ['（', '）'] }
const EN = { list: ', ', comma: ', ', semi: '; ', colon: ': ', quote: ['“', '”'], aside: [' (', ')'] }
const marks = (): typeof ZH => (currentLocale() === 'en' ? EN : ZH)

/** 「甲、乙、丙」；空的略過。 */
export const joined = (parts: (string | false | undefined)[], by: 'list' | 'comma' | 'semi' = 'list'): string => parts.filter(Boolean).join(marks()[by])
/** 「名稱：內容」。 */
export const labeled = (name: string, text: string): string => `${name}${marks().colon}${text}`
export const quoted = (text: string): string => marks().quote.join(text)
/** 接在後面的補充，「（每天）」；空的就不加。 */
export const aside = (text?: string): string => (text ? marks().aside.join(text) : '')
