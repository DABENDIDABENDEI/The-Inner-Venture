// 角色替使用者換美化包：認出名稱和地方，本來就是那一套就不換。
import { LOOK_PLACES, lookShelf, type Look, type LookPlace } from '@/core/theme'
import { i18n } from '@/core/i18n'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`store.${key}`, args)
export const placeName = (p: LookPlace): string => t(`looks.places.${p}`)
export const looks = (): Look[] => lookShelf.value?.list() ?? []
const clean = (s: string): string => s.replace(/[\s「」『』《》"“”]/g, '').toLowerCase()

/** 名稱照抄最好；少寫幾個字（「小屋」），只對到一套時也算。 */
export function findLook(said: string, list = looks()): Look | undefined {
  const word = clean(said)
  if (!word) return undefined
  const exact = list.find((l) => clean(l.name) === word || l.id === word)
  const near = list.filter((l) => clean(l.name).includes(word) || word.includes(clean(l.name)))
  return exact ?? (near.length === 1 ? near[0] : undefined)
}
/** 沒寫地方，或看不懂寫的地方，就是全部。 */
export function findPlaces(said = ''): LookPlace[] {
  const found = LOOK_PLACES.filter((p) => clean(said).includes(clean(placeName(p))))
  return found.length ? found : LOOK_PLACES
}

/** 換了哪些地方；本來就是那一套的不算。 */
export function wear(look: Look, places: LookPlace[]): LookPlace[] {
  const shelf = lookShelf.value
  const changed = places.filter((p) => shelf?.at(p) !== look.id)
  if (changed.length) shelf?.use(look.id, changed)
  return changed
}
export const report = (look: Look, changed: LookPlace[]): string => (changed.length === LOOK_PLACES.length
  ? t('links.changed', { name: look.name })
  : t('links.changedAt', { places: changed.map(placeName).join('、'), name: look.name }))

/** 現在各個地方用哪一套；全部一樣就只寫一次。 */
export function wearing(list = looks()): string {
  const names = LOOK_PLACES.map((p) => list.find((l) => l.id === lookShelf.value?.at(p))?.name ?? '')
  return new Set(names).size === 1 ? names[0] : LOOK_PLACES.map((p, i) => `${placeName(p)}「${names[i]}」`).join('，')
}
