// 很長的列表先畫一部分，捲到接近底部再多畫一些。
import { computed, onBeforeUnmount, ref, watch, type Ref } from 'vue'

const STEP = 60
/** end：放在列表最後的元素。 */
export function useMore<T>(rows: () => T[], end: Readonly<Ref<HTMLElement | null>>) {
  const n = ref(STEP)
  const more = (): void => { n.value += STEP }
  const watcher = typeof IntersectionObserver === 'undefined' ? undefined : new IntersectionObserver((seen) => { if (seen.some((x) => x.isIntersecting)) more() }, { rootMargin: '600px' })
  const shown = computed(() => rows().slice(0, n.value))
  // 每多畫一批就重新看一次，畫面很高時才會一直補到滿。
  watch([end, n], () => {
    watcher?.disconnect()
    if (end.value) watcher?.observe(end.value)
  }, { flush: 'post' })
  onBeforeUnmount(() => watcher?.disconnect())
  return { shown, hasMore: computed(() => rows().length > n.value) }
}
