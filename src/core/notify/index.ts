// 系統通知：切到別的 App 或分頁時，用手機、電腦自己的通知提醒。只有 baby机 還開著（在背景）才收得到，完全關掉就不行。
import { computed, ref } from 'vue'
import { platform } from '@/core/platform'
import { readSetting, writeSetting } from '@/core/storage'

const KEY = 'notify.system'
const wanted = ref<boolean>(readSetting(KEY, false))
const allowed = ref(platform.notifyState())
/** 開著而且系統也允許。 */
export const notifyOn = computed(() => wanted.value && allowed.value === 'granted')
export const notifyState = computed(() => allowed.value)

/** 開或關。開的時候會問系統的授權，不允許就回傳 false。 */
export async function setNotify(on: boolean): Promise<boolean> {
  if (on) allowed.value = await platform.askNotify()
  wanted.value = on && allowed.value === 'granted'
  writeSetting(KEY, wanted.value)
  return wanted.value === on
}
/** 使用者現在收得到嗎：畫面開著，或在背景但有開系統通知。角色主動說話前先看這個。 */
export const reachable = (): boolean => typeof document === 'undefined' || !document.hidden || notifyOn.value
/** tag 一樣的只留最新一則。path 是點了要打開的網址（# 後面那段）。 */
export function notify(note: { title: string; body: string; tag: string; path?: string }): void {
  if (notifyOn.value) platform.notify(note).catch((err: unknown) => { console.warn('[notify] failed', err) })
}
