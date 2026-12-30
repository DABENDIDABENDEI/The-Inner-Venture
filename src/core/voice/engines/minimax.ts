// MiniMax 的語音合成（t2a_v2）。中文自然，也可以用自己複刻的聲音。
import { base, post } from './http'
import { VoiceError, type Engine, type VoiceErrorCode, type VoiceOption } from '../types'

interface Reply { base_resp?: { status_code?: number; status_msg?: string }; data?: { audio?: string } }
interface VoiceList extends Reply { system_voice?: { voice_id: string; voice_name?: string }[]; voice_cloning?: { voice_id: string }[]; voice_generation?: { voice_id: string }[] }
const CODES: Record<number, VoiceErrorCode> = { 1002: 'limit', 1004: 'key', 1008: 'limit', 1039: 'limit', 2049: 'key' }

export function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(hex.length >> 1)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return out
}
async function read<T extends Reply>(res: Response): Promise<T> {
  const data = await res.json() as T
  const code = data.base_resp?.status_code ?? 0
  if (code) throw new VoiceError(CODES[code] ?? 'data', data.base_resp?.status_msg)
  return data
}

export const minimax: Engine = {
  id: 'minimax',
  ready: (api, key) => !!(api.endpoint && api.model && key),
  async voices(api, key): Promise<VoiceOption[]> {
    const data = await read<VoiceList>(await post(`${base(api.endpoint)}/get_voice`, key, { voice_type: 'all' }))
    const own = [...data.voice_cloning ?? [], ...data.voice_generation ?? []].map((v) => ({ id: v.voice_id, label: v.voice_id }))
    return [...own, ...(data.system_voice ?? []).map((v) => ({ id: v.voice_id, label: v.voice_name || v.voice_id }))]
  },
  async make({ text, voice, speed, pitch, api, apiKey, signal }) {
    const data = await read<Reply>(await post(`${base(api.endpoint)}/t2a_v2`, apiKey, {
      model: api.model, text, stream: false, output_format: 'hex',
      voice_setting: { voice_id: voice, speed, vol: 1, pitch: Math.round(pitch) },
      audio_setting: { format: 'mp3', sample_rate: 32000, bitrate: 128000, channel: 1 },
    }, signal))
    if (!data.data?.audio) throw new VoiceError('data')
    return new Blob([hexToBytes(data.data.audio)], { type: 'audio/mpeg' })
  },
}
