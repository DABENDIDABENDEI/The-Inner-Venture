// MD5：只用來算網易雲封面圖片的網址（瀏覽器沒有內建 MD5）。
const SHIFT = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21]
const SINES = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0)
const MIX: ((b: number, c: number, d: number) => number)[] = [
  (b, c, d) => (b & c) | (~b & d), (b, c, d) => (d & b) | (~d & c), (b, c, d) => b ^ c ^ d, (b, c, d) => c ^ (b | ~d),
]

function padded(bytes: Uint8Array): DataView {
  const block = new Uint8Array((((bytes.length + 8) >> 6) + 1) * 64)
  block.set(bytes)
  block[bytes.length] = 0x80
  const view = new DataView(block.buffer)
  view.setUint32(block.length - 8, bytes.length * 8, true)
  return view
}

export function md5(bytes: Uint8Array): Uint8Array {
  const view = padded(bytes)
  const state = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476]
  for (let at = 0; at < view.byteLength; at += 64) {
    let [a, b, c, d] = state
    for (let i = 0; i < 64; i++) {
      const round = i >> 4
      const g = [i, 5 * i + 1, 3 * i + 5, 7 * i][round] % 16
      const sum = (a + MIX[round](b, c, d) + SINES[i] + view.getUint32(at + g * 4, true)) | 0
      const turn = SHIFT[round * 4 + (i % 4)]
      ;[a, d, c, b] = [d, c, b, (b + ((sum << turn) | (sum >>> (32 - turn)))) | 0]
    }
    ;[a, b, c, d].forEach((n, i) => { state[i] = (state[i] + n) | 0 })
  }
  const out = new DataView(new ArrayBuffer(16))
  state.forEach((n, i) => out.setInt32(i * 4, n, true))
  return new Uint8Array(out.buffer)
}
