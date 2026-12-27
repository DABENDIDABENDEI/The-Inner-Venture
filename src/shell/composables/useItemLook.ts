// 一個桌面項目的外觀：全局預設＋它自己的設定 → CSS 變數、名字、用哪一套、哪一個圖示、自訂圖片。
import { computed } from 'vue'
import type { IconName } from '@/ui'
import { deskPack, itemStyles, kindOf, ownStyle, picks } from '../customize/store'
import { baseStyle, styleVars, tileAttrs, widgetImageBg } from '../customize/styleModel'
import { artSet, artTone, artUrl, isPack, lineIcon } from '../packs/packs'
import { iconIn, known } from '../packs/mine'

export function useItemLook(key: () => string) {
  return computed(() => {
    const k = key()
    const own = ownStyle(k)
    const kind = kindOf(k)
    const img = own.src === 'img' && own.img ? own.img : ''
    /** 單獨換上的圖示；沒換，或那張圖已經沒有了，就用美化包裡的。 */
    const swapped = { line: lineIcon(own.art ?? ''), art: artUrl(own.art ?? '') }
    const packed = kind === 'app' && !img && !swapped.line && !swapped.art ? iconIn(picks.home, k) : undefined
    let vars = styleVars(own)
    if (kind === 'widget' && img) {
      // 組件的邊框、圓角要一起給，底圖才不會缺一半樣式。
      if (!Object.keys(vars).length) vars = styleVars({ bw: baseStyle().bw })
      vars['--it-bg'] = widgetImageBg(img, own.imgOp ?? 100)
    }
    const { name = '', ...rest } = itemStyles[k] ?? {}
    const line: IconName | '' = swapped.line || packed?.line || ''
    const pack = isPack(own.pack) ? known(own.pack) : deskPack.value
    const art = kind === 'app' && !img ? swapped.art || packed?.art || '' : ''
    return {
      vars,
      custom: Object.keys(vars).length > 0,
      touched: Object.keys(rest).length > 0,
      label: own.label ?? true,
      name: name.trim(),
      pack,
      /** 只有和首頁不同時才標在組件上，其他情況直接繼承首頁的樣子。 */
      ownLook: pack !== deskPack.value ? pack : undefined,
      line,
      art,
      artSet: artSet(art),
      /** 圖示的底板（質感、顏色、透明度），用 v-bind 掛上去。 */
      tile: kind === 'app' ? tileAttrs(own, artTone(art), !!art) : {},
      img: kind === 'app' ? img || packed?.img || '' : '',
      fit: packed?.img ? 'cover' : own.fit ?? 'cover',
      imgOp: packed?.img ? 1 : (own.imgOp ?? 100) / 100,
    }
  })
}
