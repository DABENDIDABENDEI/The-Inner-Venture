// 白噪音的聲音是算出來的，不用下載檔案。每一種先算好一段，再接起來循環。
import type { Noise } from '../types'

const FADE = 0.5
type Random = () => number

/** 低頻較多的噪音：每一點都接著上一點慢慢變。 */
function brown(length: number, random: Random): Float32Array {
  const out = new Float32Array(length)
  for (let i = 1; i < length; i++) out[i] = (out[i - 1] + 0.02 * (random() * 2 - 1)) / 1.02
  return out.map((v) => v * 3.5)
}
function rain(length: number, rate: number, random: Random): Float32Array {
  const out = brown(length, random)
  let last = 0
  for (let i = 0; i < length; i++) {
    const white = random() * 2 - 1
    last += 0.35 * (white - last)
    out[i] = out[i] * 0.25 + last * 0.3
  }
  // 幾滴打在窗上的雨。
  for (let n = 0; n < (length / rate) * 14; n++) drop(out, Math.floor(random() * length), rate * 0.012, 0.18 * random(), random)
  return out
}
function drop(out: Float32Array, at: number, length: number, loud: number, random: Random): void {
  for (let i = 0; i < length && at + i < out.length; i++) out[at + i] += (random() * 2 - 1) * loud * (1 - i / length) ** 3
}
/** 一段剛好是兩個浪，頭尾接得起來。 */
function waves(length: number, random: Random): Float32Array {
  return brown(length, random).map((v, i) => v * (0.18 + 0.82 * Math.sin((i / length) * Math.PI * 2) ** 2) * 1.3)
}
function fire(length: number, rate: number, random: Random): Float32Array {
  const out = brown(length, random).map((v) => v * 0.45)
  for (let n = 0; n < (length / rate) * 5; n++) drop(out, Math.floor(random() * length), rate * (0.004 + 0.02 * random()), 0.75 * random(), random)
  return out
}

/** 結尾和開頭疊起來，循環時聽不出接縫。 */
export function samplesOf(noise: Noise, rate: number, seconds: number, random: Random = Math.random): Float32Array {
  const length = Math.floor(rate * seconds)
  const fade = Math.floor(rate * FADE)
  const raw = noise === 'rain' ? rain(length + fade, rate, random) : noise === 'waves' ? waves(length + fade, random) : fire(length + fade, rate, random)
  const out = raw.slice(0, length)
  for (let i = 0; i < fade; i++) out[i] = raw[i] * (i / fade) + raw[length + i] * (1 - i / fade)
  return out.map((v) => Math.max(-1, Math.min(1, v)))
}
