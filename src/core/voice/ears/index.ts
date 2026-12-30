// 聽你說話。用哪一種看設定；選的那種這台裝置不能用時，換另一種。
import { voiceSettings } from '../settings'
import { VoiceError } from '../types'
import { apiHears, listenApi } from './api'
import { listenSystem, systemHears } from './system'
import type { Ear, Hearing } from './types'

function pick(): 'system' | 'api' | undefined {
  const { ears } = voiceSettings.value
  if (ears === 'off') return
  if (ears === 'api' && apiHears()) return 'api'
  return systemHears() ? 'system' : apiHears() ? 'api' : undefined
}
export const canHear = (): boolean => !!pick()
export async function listen(hearing: Hearing): Promise<Ear> {
  const kind = pick()
  if (!kind) throw new VoiceError('unsupported')
  return kind === 'api' ? listenApi(hearing) : listenSystem(hearing)
}
export type { Ear, Hearing } from './types'
