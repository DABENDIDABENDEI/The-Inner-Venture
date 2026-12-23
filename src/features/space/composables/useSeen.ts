// 看到哪裡了：分頁、動靜、每個人的主頁各記一個時間，之後才有的就是新的。第一次打開時從現在算起。
import { ref } from 'vue'
import { readSetting, writeSetting } from '@/core/storage'

const KEY = 'space.seen'
const seen = ref<Record<string, number>>()

export function useSeen() {
  if (!seen.value) {
    seen.value = readSetting<Record<string, number>>(KEY, {})
    if (!seen.value.since) mark('since')
  }
  function mark(key: string): void {
    seen.value = { ...seen.value, [key]: Date.now() }
    writeSetting(KEY, seen.value)
  }
  const isNew = (key: string, at?: number): boolean => !!at && at > (seen.value![key] ?? seen.value!.since)
  return { mark, isNew }
}
