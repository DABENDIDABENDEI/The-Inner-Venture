// 測試用：假的內建語音和語音識別。__spoken 是念過的每一句；__hear('字') 是使用者說了一句。
export const fakeVoice = () => {
  window.__spoken = []
  window.__pace = 60
  class Utterance { constructor(text) { this.text = text } }
  let now
  const synth = {
    getVoices: () => [{ voiceURI: 'en', name: 'Alex', lang: 'en-US' }, { voiceURI: 'zh-a', name: '小晴', lang: 'zh-CN' }, { voiceURI: 'zh-b', name: '阿哲', lang: 'zh-CN' }],
    addEventListener: () => {},
    speak: (u) => {
      if (!u.text) return
      window.__spoken.push({ text: u.text, voice: u.voice?.voiceURI, rate: u.rate, pitch: u.pitch })
      now = u
      setTimeout(() => u.onstart?.(), 5)
      setTimeout(() => { if (now === u) { now = undefined; u.onend?.() } }, window.__pace)
    },
    cancel: () => { const u = now; now = undefined; u?.onerror?.({ error: 'canceled' }) },
  }
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true })
  window.SpeechSynthesisUtterance = Utterance
  let ear
  window.webkitSpeechRecognition = window.SpeechRecognition = class {
    start() { ear = this; window.__listening = true }
    stop() { window.__listening = false; setTimeout(() => this.onend?.(), 10) }
    abort() { window.__listening = false; setTimeout(() => this.onend?.(), 10) }
  }
  const tell = (text, isFinal) => ear?.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: text }], { isFinal, 0: { transcript: text } })] })
  window.__half = (text) => tell(text, false)
  window.__hear = (text) => tell(text, true)
  window.__noMic = () => ear?.onerror?.({ error: 'not-allowed' })
}
