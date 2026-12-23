// 主畫面目前用哪一套，要不要畫套組自己的底（使用者放了桌布照片時就用照片）。
import { computed } from 'vue'
import { resolvedTheme } from '@/core/theme'
import { deskPack, wallpaper } from '../customize/store'

export function usePack() {
  const paper = computed(() => {
    const photo = resolvedTheme.value === 'dark' ? wallpaper.night : wallpaper.day
    return deskPack.value !== 'glass' && !photo ? true : undefined
  })
  return { deskPack, paper }
}
