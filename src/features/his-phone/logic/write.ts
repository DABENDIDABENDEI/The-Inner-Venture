// 請角色寫出自己手機裡新增的內容。會帶上他的人設、世界書和你們最近的聊天，也告訴他已經有什麼。
import { i18n } from '@/core/i18n'
import { callMe, meFor } from '@/core/identity'
import { speakAs } from '@/core/prompt'
import { wording } from '@/core/wording'
import { TONES, type PhoneContents, type PhoneNews } from '../types'
import { ourMoney } from '../data/ours'
import { describePhone, FULL, moneyText } from './describe'
import { isEmpty, parsePhone } from './parse'
import { sinceOf, stampOf } from './when'

const AT = '2026-01-31 21:30'
/** 要寫的東西多，至少留這麼長。 */
const TOKENS = 4096
/** chats 放最後：長度不夠被截斷時，少的是聊天的最後幾句。 */
const SHAPE = {
  lock: { code: '1234', hint: '…', open: '…', give: '…' },
  look: { tone: TONES[0], wall: '…' },
  draft: { old: ['…', '…'], text: '…' },
  usage: { pickups: 63, note: '…', apps: [{ name: '…', minutes: 86 }] },
  memos: [{ title: '…', body: '…', pin: false, at: AT }],
  photos: [{ what: '…', note: '…', at: AT }, { what: '…', at: AT, gone: 12, secret: '…' }],
  songs: [{ name: '…', artist: '…', at: AT }],
  bills: [{ what: '…', amount: -36, at: AT }],
  balance: 3260.5,
  calls: [{ name: '…', out: true, minutes: 12, at: AT }, { name: '…', out: false, minutes: 0, mail: '…', at: AT }],
  web: [{ kind: 'search', text: '…', at: AT }, { kind: 'page', text: '…', at: AT }],
  chats: [{ name: '…', at: AT, lines: [{ me: true, text: '…', gone: true }, { me: false, text: '…' }] }],
}

export async function writeNews(characterId: string, phone: PhoneContents, now = Date.now()): Promise<PhoneNews> {
  const user = callMe(await meFor({ characterId }))
  const from = sinceOf(phone.madeAt, now)
  const recent = [describePhone(phone, FULL), moneyText(await ourMoney(characterId), user)].filter(Boolean).join('\n')
  const task = [
    wording('his-phone.ai.task', { user, since: stampOf(from), now: stampOf(now) }),
    ...(recent ? [wording('his-phone.ai.have', { recent })] : []),
    i18n.global.t('his-phone.ai.json', { tones: TONES.join(', ') }), JSON.stringify(SHAPE),
  ].join('\n')
  const news = parsePhone(await speakAs(characterId, task, undefined, TOKENS), { from, now }, user)
  if (isEmpty(news)) throw new Error('Empty reply')
  return news
}
