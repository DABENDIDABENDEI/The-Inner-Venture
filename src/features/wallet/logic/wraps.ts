// 包裝：角色寫的名稱認成哪一款、每位角色常用哪一款、你上次選哪一款。樣子在 core/theme/tokens-packet.css 和 components/art。
import { readSetting, writeSetting } from '@/core/storage'
import { hashOf } from '@/core/scenes'
import { WRAPS, type Deal, type Wrap } from '../types'

const isWrap = (x: unknown): x is Wrap => WRAPS.includes(x as Wrap)
/** 以前沒有包裝的，都算第一款。 */
export const wrapOf = (d?: Pick<Deal, 'wrap'>): Wrap => (isWrap(d?.wrap) ? d.wrap : WRAPS[0])
/** 角色沒有特別挑時用的：每位固定一款。 */
export const usualOf = (characterId: string): Wrap => WRAPS[hashOf(characterId) % WRAPS.length]

const WORDS: Record<Wrap, RegExp> = { cloth: /布偶|布藝|布艺/, star: /星星/, stamp: /邮票|郵票/, comic: /漫画|漫畫/, night: /星空/ }
/** 「包装：星空」「星空款」。別的字（祝福語、小卡）不會被當成包裝。 */
export function readWrap(piece: string): Wrap | undefined {
  const said = /^(?:包装|包裝)\s*[:：]?\s*(.{1,8})$/.exec(piece)?.[1] ?? /^(?:用)?(.{2,4})款(?:包装|包裝)?$/.exec(piece)?.[1]
  return said ? WRAPS.find((x) => WORDS[x].test(said)) : undefined
}

const KEY = 'wallet.wrap'
export const lastWrap = (): Wrap => wrapOf({ wrap: readSetting<Wrap>(KEY, WRAPS[0]) })
export const keepWrap = (wrap: Wrap): void => { writeSetting(KEY, wrap) }
