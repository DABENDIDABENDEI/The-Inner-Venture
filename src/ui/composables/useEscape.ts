import { watch, type Ref } from 'vue'

// All close paths use the same stack, including dialogs opened inside a sheet.
const layers: Ref<boolean>[] = []
export function topLayer() {
  return layers.at(-1)
}
function escape(e: KeyboardEvent) {
  const layer = topLayer()
  if (layer && e.key === 'Escape' && !e.defaultPrevented) {
    e.preventDefault()
    layer.value = false
  }
}

export function useEscape(open: Ref<boolean>): void {
  watch(open, (visible, _, cleanup) => {
    if (!visible) return
    layers.push(open)
    document.addEventListener('keydown', escape)
    cleanup(() => {
      layers.splice(layers.indexOf(open), 1)
      if (!layers.length) document.removeEventListener('keydown', escape)
    })
  }, { immediate: true, flush: 'sync' })
}
