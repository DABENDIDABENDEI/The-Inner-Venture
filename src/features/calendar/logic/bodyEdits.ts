// 角色幫你記的經期，一行一件：「開始 2026-12-28」「結束 2027-01-01」「取消 2026-12-28」「2026-12-29 流量多 痛經明顯 腰痠」。日期沒寫就是今天。
import { everyWay } from '@/core/i18n'
import { SIGNS, type Body, type Level } from './body'
import { readWhen } from './planEdits'

export interface BodyEdit { date: string; kind?: 'on' | 'last' | 'off'; body: Body }

const KINDS: [RegExp, 'on' | 'last' | 'off'][] = [[/取消|记错|記錯/, 'off'], [/开始|開始|来了|來了/, 'on'], [/结束|結束|最后一天|最後一天/, 'last']]
const FLOW: [RegExp, Level][] = [[/流量\s*[：:]?\s*很?(?:少|小)/, 1], [/流量\s*[：:]?\s*(?:中|普通|正常)/, 2], [/流量\s*[：:]?\s*很?(?:多|大)/, 3]]
const PAIN: [RegExp, Level][] = [[/(?:痛经|痛經|经痛|經痛)\s*[：:]?\s*(?:轻|輕|有点|有點)/, 1], [/(?:痛经|痛經|经痛|經痛)\s*[：:]?\s*明/, 2], [/(?:痛经|痛經|经痛|經痛)\s*[：:]?\s*(?:严|嚴|很)/, 3]]
const pick = <T>(list: [RegExp, T][], text: string): T | undefined => list.find(([word]) => word.test(text))?.[1]

export function readBodyEdits(text: string, today: string): BodyEdit[] {
  return text.split('\n').flatMap((line) => {
    const { date = today, rest } = readWhen(line, today)
    const low = rest.toLowerCase()
    const signs = SIGNS.filter((s) => everyWay(`calendar.body.signs.${s}`).some((x) => low.includes(x.toLowerCase())))
    const [flow, pain, kind] = [pick(FLOW, rest), pick(PAIN, rest), pick(KINDS, rest)]
    const body: Body = { ...(flow ? { flow } : {}), ...(pain ? { pain } : {}), ...(signs.length ? { signs } : {}) }
    // 還沒到的日子不能記。
    return date > today || (!kind && !Object.keys(body).length) ? [] : [{ date, kind, body }]
  })
}

/** 加上新說的；沒說到的照舊。和原本一樣時沒有。 */
export function mergeBody(old: Body = {}, more: Body): Body | undefined {
  const signs = SIGNS.filter((s) => old.signs?.includes(s) || more.signs?.includes(s))
  const next: Body = { flow: more.flow ?? old.flow, pain: more.pain ?? old.pain, signs: signs.length ? signs : undefined }
  const changed = next.flow !== old.flow || next.pain !== old.pain || signs.length !== (old.signs?.length ?? 0)
  return changed ? next : undefined
}
