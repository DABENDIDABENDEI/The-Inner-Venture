// 內建提示詞組和段落的名稱：存的時候是簡體，沒改過名的照介面語言顯示，改過的照原樣。
import { currentLocale, i18n, DEFAULT_LOCALE, type Locale } from '@/core/i18n'

const PRESETS = ['online', 'interact']
const BLOCKS = ['scene', 'worldbook', 'card', 'examples', 'persona', 'memory', 'bond', 'notes', 'life', 'reply', 'writing', 'abilities', 'night', 'history', 'final']

function shown(name: string, kind: 'presets' | 'blocks', ids: string[]): string {
  const say = (id: string, locale: Locale = currentLocale()): string => i18n.global.t(`prompts.builtin.${kind}.${id}`, {}, { locale })
  const id = ids.find((x) => say(x, DEFAULT_LOCALE) === name)
  return id ? say(id) : name
}
export const presetName = (name = ''): string => shown(name, 'presets', PRESETS)
export const blockName = (title: string): string => shown(title, 'blocks', BLOCKS)
