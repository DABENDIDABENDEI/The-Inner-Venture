// 播放白噪音：開著而且正在倒數時才有聲音。
import { computed, ref, watch } from 'vue'
import type { Noise } from '../types'
import { samplesOf } from './noise-samples'
import { options } from './options'
import { timer } from './timer'

const SECONDS = 12
const VOLUME = 0.5
export const noiseOn = ref(false)
const wanted = computed<Noise | undefined>(() => (noiseOn.value && timer.running.value ? options.value.noise : undefined))

let context: AudioContext | undefined
let playing: { source: AudioBufferSourceNode; gain: GainNode } | undefined

function stop(): void {
  if (!playing || !context) return
  const { source, gain } = playing
  gain.gain.setTargetAtTime(0, context.currentTime, 0.15)
  source.stop(context.currentTime + 0.8)
  playing = undefined
}
function play(noise: Noise): void {
  context ??= new AudioContext()
  void context.resume()
  const data = samplesOf(noise, context.sampleRate, SECONDS)
  const buffer = context.createBuffer(1, data.length, context.sampleRate)
  buffer.getChannelData(0).set(data)
  const source = new AudioBufferSourceNode(context, { buffer, loop: true })
  const gain = new GainNode(context, { gain: 0 })
  gain.gain.setTargetAtTime(VOLUME, context.currentTime, 0.3)
  source.connect(gain).connect(context.destination)
  source.start()
  playing = { source, gain }
}

export function watchNoise(): void {
  watch(wanted, (noise) => {
    try {
      stop()
      if (noise) play(noise)
    } catch (err) { console.warn('[pomodoro] noise failed', err) }
  })
}
