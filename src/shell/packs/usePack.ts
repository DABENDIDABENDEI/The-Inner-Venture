// 主畫面目前用哪一套，要不要畫套組自己的底（有桌布照片時就用照片）。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { deskPack, photoAt } from '../customize/store'
import { myPack } from './mine'
import { isMine, type PackId } from './packs'

export function usePack() {
  const paper = computed(() => (deskPack.value !== 'glass' && !photoAt('home') ? true : undefined))
  return { deskPack, paper }
}

/** 每一套的名字；自製的用使用者取的。short 給放不下長名字的地方。 */
export function usePackName() {
  const { t } = useI18n()
  return (p: PackId, short = false): string => (isMine(p) ? myPack(p)?.name ?? '' : t(`shell.packs.${short ? 'short' : 'names'}.${p}`))
}
