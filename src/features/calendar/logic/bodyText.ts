import { i18n } from '@/core/i18n'
import type { Body } from './body'

/** 「流量多 · 痛经明显 · 腰酸、疲倦」；沒記就是空的。 */
export function bodyText({ flow, pain, signs = [] }: Body, join = ' · '): string {
  const t = (key: string): string => i18n.global.t(`calendar.body.${key}`)
  return [flow && t(`flowText.${flow}`), pain && t(`painText.${pain}`), signs.map((s) => t(`signs.${s}`)).join('、')].filter(Boolean).join(join)
}
