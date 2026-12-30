// 把登入網址畫成二維碼圖片。在手機上畫，不經過別的網站。背景一定是白的，深色模式也掃得到。
import { MusicError } from '../types'

const SIZE = 480
export async function drawQr(text: string): Promise<string> {
  const { encode } = await import('uqr')
  const { data, size } = encode(text, { ecc: 'M', border: 3 })
  const dot = Math.ceil(SIZE / size)
  const canvas = Object.assign(document.createElement('canvas'), { width: size * dot, height: size * dot })
  const pen = canvas.getContext('2d')
  if (!pen) throw new MusicError('data')
  pen.fillStyle = 'white'
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.fillStyle = 'black'
  data.forEach((row, y) => row.forEach((on, x) => { if (on) pen.fillRect(x * dot, y * dot, dot, dot) }))
  return canvas.toDataURL('image/png')
}
