// 聊天室名字下面現在要顯示哪一句：回覆時是「正在輸入」，平常輪流；他更新了哪一項就先換到那一項。
import { computed, ref, watch, type Ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { fillNames } from '@/core/prompt'
import { barOf } from '../data/statusBar'
import type { Live } from '../logic/engine'
import { idleLines, typingLine } from '../logic/statusBar'
import type { ChatContact } from '../types'

export function useStatusLine(contact: Ref<ChatContact | undefined>, writing: Ref<Live | undefined>, user: () => string) {
  const { t } = useI18n()
  const bar = computed(() => barOf(contact.value))
  const fill = (text: string): string => fillNames(text, { char: contact.value?.name ?? '', user: user() })
  const idle = computed(() => (contact.value?.members ? [t('chat.group.count', { n: contact.value.members.length })] : contact.value ? idleLines(contact.value, bar.value, { online: t('chat.status.online'), days: (n) => t('chat.status.dayText', { n }) }).map(fill) : []))
  const at = ref(0)
  watch(idle, (now, old) => {
    const fresh = now.findIndex((l) => !old.includes(l))
    at.value = fresh >= 0 ? fresh : at.value % (now.length || 1)
  })
  watch([() => idle.value.length > 1 && !writing.value, () => bar.value.every], ([on, every], _, cleanup) => {
    if (!on || !every) return
    const timer = setInterval(() => { at.value = (at.value + 1) % idle.value.length }, every * 1000)
    cleanup(() => clearInterval(timer))
  }, { immediate: true })
  const typing = computed(() => !!writing.value)
  const text = computed(() => (writing.value ? contact.value?.members ? t('chat.typingNow') : fill(typingLine(bar.value, writing.value.roll, t('chat.typingNow'))) : idle.value[at.value] ?? ''))
  return { text, typing }
}
