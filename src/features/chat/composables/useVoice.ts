// 聊天室裡的語音和通話：播語音、傳語音、打電話。離開聊天室就停下正在播的。
import { onUnmounted, type Ref } from 'vue'
import { useRouter } from 'vue-router'
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { unlockVoice } from '@/core/voice'
import { showToast } from '@/ui'
import type { Recording } from './useRecorder'
import { keepClip } from '../logic/clip'
import { playVoice, stopVoice, voicePlaying } from '../logic/voice'
import type { ChatContact, ChatMessage, NewMessage } from '../types'

interface Room { id: Ref<string>; contact: Ref<ChatContact | undefined>; messages: Ref<ChatMessage[]>; send: (msg: Omit<NewMessage, 'from'>) => Promise<boolean> }

export function useVoice({ id, contact, messages, send }: Room) {
  const { t } = useI18n()
  const router = useRouter()
  async function play(m: ChatMessage): Promise<void> {
    const failed = await playVoice(id.value, m, () => messages.value, (x) => x.who ?? contact.value?.characterId)
    if (failed) showToast(t(m.from === 'me' && failed === 'data' ? 'chat.voice.noClip' : `common.voice.${failed}`), 'error')
  }
  async function speak({ text, seconds, audio }: Recording): Promise<void> {
    const clip = audio && keepClip(audio)
    await send({ text, voice: { seconds, ...(clip ? { clip: clip.id } : {}) } })
    clip?.release()
  }
  function dial(): void {
    unlockVoice()
    void router.push(featureRoute('chat', 'call', { id: id.value, dial: '1' }))
  }
  onUnmounted(() => { if (voicePlaying(messages.value)) stopVoice() })
  return { play, speak, dial }
}
