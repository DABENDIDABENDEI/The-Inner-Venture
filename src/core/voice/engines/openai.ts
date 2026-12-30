// OpenAI 相容的語音服務（/audio/speech），很多中轉站也有。
import { base, post } from './http'
import { VoiceError, type Engine } from '../types'

const VOICES = ['alloy', 'ash', 'ballad', 'coral', 'echo', 'fable', 'onyx', 'nova', 'sage', 'shimmer', 'verse']

export const openai: Engine = {
  id: 'openai',
  ready: (api, key) => !!(api.endpoint && api.model && key),
  voices: async () => VOICES.map((id) => ({ id, label: id })),
  async make({ text, voice, speed, api, apiKey, signal }) {
    const res = await post(`${base(api.endpoint)}/audio/speech`, apiKey, { model: api.model, voice: voice || VOICES[0], input: text, speed, response_format: 'mp3' }, signal)
    const blob = await res.blob()
    // 有的中轉站出錯時照樣回 200，內容卻是 JSON。
    if (!blob.size || /json|html/.test(blob.type)) throw new VoiceError('data')
    return blob.type ? blob : new Blob([blob], { type: 'audio/mpeg' })
  },
}
