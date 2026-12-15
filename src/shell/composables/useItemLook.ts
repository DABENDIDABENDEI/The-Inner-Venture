// 一個桌面項目的外觀：全局預設＋它自己的設定 → CSS 變數、要不要顯示名字、自訂圖片。
import { computed } from 'vue'
import { itemStyles, kindOf, ownStyle } from '../customize/store'
import { styleVars, widgetImageBg } from '../customize/styleModel'

export function useItemLook(key: () => string) {
  return computed(() => {
    const k = key()
    const own = ownStyle(k)
    const kind = kindOf(k)
    const vars = styleVars(own, kind)
    const img = own.src === 'img' && own.img ? own.img : ''
    if (kind === 'widget' && img) vars['--it-bg'] = widgetImageBg(img, own.imgOp ?? 100)
    return {
      vars,
      custom: Object.keys(vars).length > 0,
      touched: !!itemStyles[k],
      label: own.label ?? true,
      img: kind === 'app' ? img : '',
      fit: own.fit ?? 'cover',
      imgOp: (own.imgOp ?? 100) / 100,
    }
  })
}
