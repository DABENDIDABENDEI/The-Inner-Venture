// 他知道自己手機裡有什麼，也能自己寫備忘錄、存照片、換桌布、換密碼。已經有的不會再寫一次。被他發現你看過手機時，他之後也記得。
import { loadRepo, type ChatExtension } from '@/core/feature'
import { formatDateTime, i18n } from '@/core/i18n'
import { wording } from '@/core/wording'
import { yourPhotos } from './data/ours'
import type { HisPhoneRepo } from './data/repo'
import { BRIEF, describePhone } from './logic/describe'
import { readLock } from './logic/parse'

const repo = (): Promise<HisPhoneRepo> => loadRepo<HisPhoneRepo>('his-phone')
/** 你看過手機的事，兩天內還會提。 */
const REMEMBER = 48 * 3_600_000
const parts = (text: string): [string, string] => {
  const [first, ...rest] = text.split('\n')
  return [first.trim(), rest.join('\n').trim()]
}

/** 你什麼時候看過他的手機、看到了什麼。沒被發現的不說。 */
async function peekText(characterId: string, user: string): Promise<string> {
  const { peek } = await (await repo()).contents(characterId)
  if (!peek?.known || Date.now() - peek.at > REMEMBER) return ''
  const recent = peek.found?.map((x) => `- ${x}`).join('\n') || i18n.global.t('his-phone.ai.none')
  return wording('his-phone.links.seenText', { user, time: formatDateTime(new Date(peek.at)), recent })
}
/** 桌布：畫面的描述，或你最近傳給他的那張照片。 */
async function setWall(characterId: string, text: string): Promise<false | void> {
  const what = text.split('\n')[0].trim().slice(0, 60)
  const photo = /^(照片|圖片|图片|photo)$/i.test(what) ? (await yourPhotos(characterId)).at(-1)?.assetId : undefined
  if (/^(照片|圖片|图片|photo)$/i.test(what) && !photo) return false
  return await (await repo()).setLook(characterId, photo ? { assetId: photo } : { wall: what }) ? undefined : false
}
async function setPasscode(characterId: string, text: string): Promise<false | void> {
  const [code, hint] = parts(text)
  const lock = readLock(code, hint)
  // 不是四位數字時，只有明確說不設才取消。
  if (!lock && !/^(不设|不設|取消|无|無|none|off)/i.test(code)) return false
  return await (await repo()).setLock(characterId, lock) ? undefined : false
}

export const chat: ChatExtension = {
  knows: [
    {
      id: 'phone', label: 'his-phone.links.phone', short: 'his-phone.links.phoneShort', icon: 'phone', defaultOn: true, solo: true,
      build: async ({ characterId }) => {
        const recent = characterId ? describePhone(await (await repo()).contents(characterId), BRIEF) : ''
        return recent && wording('his-phone.links.phoneText', { recent })
      },
    },
    {
      id: 'seen', label: 'his-phone.links.seen', short: 'his-phone.links.seenShort', icon: 'eye', defaultOn: true, solo: true,
      build: async ({ characterId, userName }) => (characterId ? peekText(characterId, userName) : ''),
    },
  ],
  actions: [
    {
      tag: 'memo', label: 'his-phone.links.memo', short: 'his-phone.links.memoShort', icon: 'paste', guide: 'his-phone.links.memoGuide', defaultOn: true, anywhere: true, about: 'phone',
      run: async (text, { characterId }) => {
        const [title, body] = parts(text)
        return characterId && await (await repo()).addMemo(characterId, title.slice(0, 40), body) ? undefined : false
      },
    },
    {
      tag: 'photo', label: 'his-phone.links.photo', short: 'his-phone.links.photoShort', icon: 'photo', guide: 'his-phone.links.photoGuide', defaultOn: true, about: 'phone',
      run: async (text, { characterId }) => {
        const [what, note] = parts(text)
        return characterId && await (await repo()).addShot(characterId, what.slice(0, 80), note.slice(0, 80)) ? undefined : false
      },
    },
    {
      tag: 'wallpaper', label: 'his-phone.links.wall', short: 'his-phone.links.wallShort', icon: 'palette', guide: 'his-phone.links.wallGuide', defaultOn: true, about: 'phone',
      run: async (text, { characterId }) => (characterId ? setWall(characterId, text) : false),
    },
    {
      tag: 'passcode', label: 'his-phone.links.code', short: 'his-phone.links.codeShort', icon: 'shield', guide: 'his-phone.links.codeGuide', defaultOn: true, anywhere: true, group: 'never', about: 'phone',
      run: async (text, { characterId }) => (characterId ? setPasscode(characterId, text) : false),
    },
  ],
}
