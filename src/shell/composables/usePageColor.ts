// 整頁最底下，和手機瀏覽器上下兩條的顏色，跟著目前的背景走。
import { nextTick, watch, type Ref } from 'vue'
import { resolvedTheme } from '@/core/theme'
import type { PackId } from '../packs/packs'
import { myPack } from '../packs/mine'

export function usePageColor(phone: Ref<HTMLElement | undefined>, pack: Ref<PackId>): void {
  watch([resolvedTheme, pack, phone, () => myPack(pack.value)], async () => {
    await nextTick()
    if (!phone.value) return
    const color = getComputedStyle(phone.value).getPropertyValue('--page-color').trim()
    if (!color) return
    document.documentElement.style.setProperty('--page-bg', color)
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', color)
  }, { immediate: true, flush: 'post' })
}
