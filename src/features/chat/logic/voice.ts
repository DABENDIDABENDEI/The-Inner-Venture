// 播放語音訊息。全 App 同時只播一則；播完接著播後面還沒聽過的。
import { shallowRef } from 'vue'
import { loadRepo } from '@/core/feature'
import { readImage } from '@/core/storage'
import { hush, playClip, say, speaking, unlockVoice, VoiceError, type VoiceErrorCode } from '@/core/voice'
import type { ChatRepo } from '../data/repo'
import type { ChatMessage } from '../types'

/** 正在等聲音做好的那一則。 */
const loading = shallowRef('')
export const voiceState = (id: string): 'idle' | 'loading' | 'playing' => (loading.value === id ? 'loading' : speaking.value === id ? 'playing' : 'idle')

/** 你自己的語音沒有錄音檔時（用內建語音識別），就只能看文字。 */
async function sound(m: ChatMessage, who?: string): Promise<boolean> {
  loading.value = m.id
  const onStart = (): void => { if (loading.value === m.id) loading.value = '' }
  try {
    const clip = m.voice?.clip && await readImage(m.voice.clip)
    if (clip) return await playClip(clip, { id: m.id, onStart })
    if (m.from === 'me') throw new VoiceError('data')
    return await say(m.text, { id: m.id, who, onStart })
  } finally { onStart() }
}

/** 他的下一則還沒聽過的語音。 */
export const nextUnheard = (messages: ChatMessage[], id: string): ChatMessage | undefined =>
  messages.slice(messages.findIndex((m) => m.id === id) + 1).find((m) => m.from === 'them' && m.voice && !m.voice.heard)

/** 播這一則。再點一次就停下。回傳播不出來的原因。 */
export async function playVoice(chatId: string, first: ChatMessage, list: () => ChatMessage[], who: (m: ChatMessage) => string | undefined): Promise<VoiceErrorCode | undefined> {
  if (voiceState(first.id) !== 'idle') { loading.value = ''; hush(); return }
  unlockVoice()
  try {
    for (let m: ChatMessage | undefined = first; m; m = m.from === 'them' ? nextUnheard(list(), m.id) : undefined) {
      const playing = sound(m, who(m))
      if (m.from === 'them' && !m.voice?.heard) await (await loadRepo<ChatRepo>('chat')).heard(chatId, m.id)
      if (!await playing) return
    }
  } catch (err) { return err instanceof VoiceError ? err.code : 'play' }
}
export function stopVoice(): void {
  loading.value = ''
  hush()
}
/** 正在播的是不是這段對話裡的。 */
export const voicePlaying = (messages: ChatMessage[]): boolean => messages.some((m) => m.voice && voiceState(m.id) !== 'idle')
