import { i18n, joined } from '@/core/i18n'
import type { Body } from './body'

/** 「流量多 · 痛经明显 · 腰酸、疲倦」，by 是 comma 時用逗號隔開；沒記就是空的。 */
export function bodyText({ flow, pain, signs = [] }: Body, by?: 'comma'): string {
  const t = (key: string): string => i18n.global.t(`calendar.body.${key}`)
  const parts = [flow && t(`flowText.${flow}`), pain && t(`painText.${pain}`), joined(signs.map((s) => t(`signs.${s}`)))].filter((x) => !!x) as string[]
  return by ? joined(parts, by) : parts.join(' · ')
}
