// 語音：把字念出來、把你說的話變成字。通話、語音訊息都用這裡，用哪家服務由設定決定。
export type * from './types'
export { VoiceError } from './types'
export { setVoice, setVoiceApi, setVoiceKey, setVoiceOf, voiceKeys, voiceOf, voiceSettings } from './settings'
export { hush, listVoices, playClip, prepare, say, speaking, unlockVoice, voiceReady, type SayOptions } from './say'
export { clearClips } from './clips'
export { canHear, listen, type Ear, type Hearing } from './ears'
export { secondsOf, sentences, spoken } from './text'
export { playTone } from './tone'
