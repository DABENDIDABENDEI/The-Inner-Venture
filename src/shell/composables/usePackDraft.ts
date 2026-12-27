// 製作或編輯一套美化包：改的都先放在這裡，按保存才寫進去。離開時放掉沒用到的圖片。
import { computed, onUnmounted, reactive, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { prepareImage } from '@/core/assets'
import { useDraft } from '@/ui'
import { itemStyles, picks } from '../customize/store'
import { VEIL, darkPalette, forgetImages, imageIcon, myPack, myPacks, newPackId, removePack, savePack, showImage, type MyPack } from '../packs/mine'
import { BASE_PACK, PACK_PLACES, type PackPlace } from '../packs/packs'
import { PRESETS, paletteVars, type Palette } from '../packs/palette'

export type PackDraft = Omit<MyPack, 'id'>
export type Mode = 'light' | 'dark'
const NAME_MAX = 20
const ICON_EDGE = 256
const PHOTO_EDGE = 1440

export function usePackDraft(id: string, place: PackPlace) {
  const { t } = useI18n()
  const found = myPack(id)
  const draft = reactive<PackDraft>(found ? JSON.parse(JSON.stringify(found)) as PackDraft : { name: '', light: { ...PRESETS.white }, icons: {}, photo: {}, veil: VEIL })
  const fallbackName = t('shell.maker.untitled', { n: myPacks.value.length + 1 })
  const { dirty, mark } = useDraft(() => draft)
  const mode = ref<Mode>('light')
  const palette = computed<Palette>(() => (mode.value === 'dark' ? darkPalette(draft) : draft.light))
  const preview = computed(() => ({ vars: { ...paletteVars(palette.value), '--paper-veil': String(draft.veil / 100) }, icons: draft.icons }))

  const releases: (() => void)[] = []
  let left = false
  onUnmounted(() => {
    left = true
    releases.forEach((release) => release())
    forgetImages()
  })
  async function upload(file: File, edge: number): Promise<string | undefined> {
    const { id: image, release } = await prepareImage(file, edge)
    if (left) { release(); return }
    releases.push(release)
    await showImage(image)
    return image
  }
  async function uploadIcon(app: string, file: File): Promise<void> {
    const image = await upload(file, ICON_EDGE)
    if (image) draft.icons[app] = imageIcon(image)
  }
  async function uploadPhoto(k: 'day' | 'night', file: File): Promise<void> {
    const image = await upload(file, PHOTO_EDGE)
    if (image) draft.photo[k] = image
  }

  /** 新做的存好就用在剛才挑的那個位置。 */
  async function save(): Promise<void> {
    const pack: MyPack = { ...draft, id: found?.id ?? newPackId(), name: draft.name.trim().slice(0, NAME_MAX) || fallbackName }
    await savePack(pack)
    if (!found) picks[place] = pack.id
    mark()
  }
  async function remove(): Promise<void> {
    if (!found) return
    await removePack(found.id)
    for (const p of PACK_PLACES) if (picks[p] === found.id) picks[p] = BASE_PACK
    for (const s of Object.values(itemStyles)) if (s.pack === found.id) delete s.pack
    mark()
  }
  return { found, draft, dirty, mode, palette, preview, fallbackName, uploadIcon, uploadPhoto, save, remove, NAME_MAX }
}
