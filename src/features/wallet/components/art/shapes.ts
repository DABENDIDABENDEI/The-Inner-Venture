// 五款包裝的形狀。顏色都在 tokens-packet.css，這裡只有線條。加一款：這裡補一組，tokens 補一組，WRAPS 補一個名稱。
import type { Wrap } from '../../types'

/** 圓角的五角星（或更多角）。描邊用圓角接合，尖的地方就會圓圓的。 */
export function starPath(cx: number, cy: number, outer: number, inner = outer * 0.52, points = 5, turn = -90): string {
  return `${Array.from({ length: points * 2 }, (_, i) => {
    const a = ((turn + (180 / points) * i) * Math.PI) / 180
    const r = i % 2 ? inner : outer
    return `${i ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`
  }).join('')}Z`
}
/** 郵票的齒孔邊：每邊 n 個往內的半圓。 */
export function stampPath(x: number, y: number, w: number, h: number, nx: number, ny: number, r: number): string {
  const side = (dx: number, dy: number, n: number, far: number): string => {
    const gap = (far - n * r * 2) / (n + 1)
    return Array.from({ length: n }, () => `l${dx * gap} ${dy * gap}a${r} ${r} 0 0 0 ${dx * r * 2} ${dy * r * 2}`).join('') + `l${dx * gap} ${dy * gap}`
  }
  return `M${x} ${y}${side(1, 0, nx, w)}${side(0, 1, ny, h)}${side(-1, 0, nx, w)}${side(0, -1, ny, h)}Z`
}
export const HEART = 'M50 78C31 64 21 53 21 41c0-10 7-17 16-17 6 0 10 3 13 8 3-5 7-8 13-8 9 0 16 7 16 17 0 12-10 23-29 37z'
/** 左邊那隻翅膀，右邊的左右翻過來。 */
export const WING = 'M30 40C22 22 6 17 2 25c-2 5 0 11 5 13-6 0-8 7-3 11-3 4 1 10 8 10 8 1 15-3 20-9z'
export const BOLT = 'M60 6 20 57h23L35 95l45-54H56z'
export const MOON = 'M64 13a38 38 0 1 0 23 50A32 32 0 0 1 64 13z'

interface Pouch {
  /** 整個歪一點，比較活潑。 */
  turn: number
  body: string
  /** 蓋子翻開以後，前面那片的上緣。 */
  front: string
  flap: string
  /** 縫線：身體上的、蓋子上的。 */
  seams: [string, string]
  seal: { x: number; y: number; size: number }
  /** 拆開後露出來的卡片。 */
  card: string
}
export const POUCH: Record<Wrap, Pouch> = {
  cloth: {
    turn: -7, body: 'M32 20h56q17 0 18 17l3 53q1 19-18 19H29q-19 0-18-19l3-53q1-17 18-17z',
    front: 'M13 46c10 18 28 24 47 24s37-6 47-24l2 44q1 19-18 19H29q-19 0-18-19z',
    flap: 'M32 20h56q17 0 18 17v9c0 15-19 27-46 27S14 61 14 46v-9q1-17 18-17z',
    seams: ['M19 66l-1 24q0 11 11 11h62q11 0 11-11l-1-24', 'M21 44c0 11 16 21 39 21s39-10 39-21v-6q0-10-11-10H32q-11 0-11 10z'],
    seal: { x: 60, y: 74, size: 46 }, card: 'M40 6h40q14 0 14 14v52H26V20Q26 6 40 6z',
  },
  star: {
    turn: 5, body: 'M24 27h72q15 0 15 15v48q0 15-15 15H24q-15 0-15-15V42q0-15 15-15z',
    front: 'M9 46l40 28q11 7 22 0l40-28v44q0 15-15 15H24q-15 0-15-15z',
    flap: 'M24 27h72q15 0 15 15v4L71 74q-11 7-22 0L9 46v-4q0-15 15-15z',
    seams: ['M16 62v27q0 9 9 9h70q9 0 9-9V62', 'M16 43l37 25q7 5 14 0l37-25q0-9-9-9H25q-9 0-9 9z'],
    seal: { x: 60, y: 72, size: 48 }, card: 'M30 8h60q8 0 8 8v52H22V16q0-8 8-8z',
  },
  stamp: {
    turn: -5, body: 'M16 28h88q8 0 8 8v60q0 8-8 8H16q-8 0-8-8V36q0-8 8-8z',
    front: 'M8 34l52 38 52-38v62q0 8-8 8H16q-8 0-8-8z',
    flap: 'M16 28h88q7 0 8 7L64 71q-4 3-8 0L8 35q1-7 8-7z',
    seams: ['M15 52v45h90V52', ''],
    seal: { x: 60, y: 70, size: 56 }, card: 'M26 8h68q4 0 4 4v56H22V12q0-4 4-4z',
  },
  comic: {
    turn: 6, body: 'M26 11h68q5 0 5 5v88q0 5-5 5H26q-5 0-5-5V16q0-5 5-5z',
    front: 'M21 40l39 20 39-20v64q0 5-5 5H26q-5 0-5-5z',
    flap: 'M26 11h68q5 0 5 5v26L60 64 21 42V16q0-5 5-5z',
    seams: ['', ''],
    seal: { x: 60, y: 62, size: 62 }, card: 'M31 2h58v60H31z',
  },
  night: {
    turn: -4, body: 'M38 11h44q18 0 18 18v62q0 18-18 18H38q-18 0-18-18V29q0-18 18-18z',
    front: 'M20 40q40 30 80 0v51q0 18-18 18H38q-18 0-18-18z',
    flap: 'M38 11h44q18 0 18 18v13q-40 40-80 0V29q0-18 18-18z',
    seams: ['M27 60v31q0 11 11 11h44q11 0 11-11V60', 'M27 38q33 30 66 0v-9q0-11-11-11H38q-11 0-11 11z'],
    seal: { x: 60, y: 64, size: 44 }, card: 'M42 3h36q12 0 12 12v48H30V15Q30 3 42 3z',
  },
}

/** 拆開場景裡的大紅包（寬 300）。front 是前面的口袋，flap 是蓋子，都從口袋上緣算起。 */
export const BIG: Record<Wrap, { front: string; flap: string; seams: [string, string]; seal: { y: number; size: number } }> = {
  cloth: {
    front: 'M4 22C4 8 18 4 27 14c26 40 68 58 123 58s97-18 123-58c9-10 23-6 23 8v142q0 42-42 42H46q-42 0-42-42z',
    flap: 'M44-86h212q40 0 40 40v44C296 80 230 126 150 126S4 80 4-2v-44q0-40 40-40z',
    seams: ['M15 44v120q0 31 31 31h208q31 0 31-31V44C255 72 210 84 150 84S45 72 15 44z', 'M44-75h212q29 0 29 29v44C285 72 226 115 150 115S15 72 15-2v-44q0-29 29-29z'], seal: { y: 128, size: 92 },
  },
  star: {
    front: 'M4 20Q4 4 18 12l110 62q22 12 44 0L282 12q14-8 14 8v154q0 32-32 32H36q-32 0-32-32z',
    flap: 'M36-86h228q32 0 32 32V4q0 14-12 21L174 118q-24 14-48 0L16 25Q4 18 4 4v-58q0-32 32-32z',
    seams: ['M15 34v140q0 21 21 21h228q21 0 21-21V34L178 92q-28 15-56 0z', 'M36-75h228q21 0 21 21V2q0 9-8 14L169 107q-19 11-38 0L23 16q-8-5-8-14v-56q0-21 21-21z'], seal: { y: 118, size: 98 },
  },
  stamp: {
    front: 'M4 12l138 88q8 5 16 0L296 12v182q0 12-12 12H16q-12 0-12-12z',
    flap: 'M16-86h268q12 0 12 12v70L158 116q-8 6-16 0L4-4v-70q0-12 12-12z',
    seams: ['M15 36v159h270V36', ''], seal: { y: 118, size: 116 },
  },
  comic: {
    front: 'M4 8l146 66L296 8v190q0 8-8 8H12q-8 0-8-8z',
    flap: 'M12-86h276q8 0 8 8V28L150 104 4 28V-78q0-8 8-8z',
    seams: ['', ''], seal: { y: 104, size: 122 },
  },
  night: {
    front: 'M4 10q146 116 292 0v154q0 42-42 42H46q-42 0-42-42z',
    flap: 'M46-86h208q42 0 42 42V8q-146 164-292 0v-52q0-42 42-42z',
    seams: ['M15 34q135 88 270 0v130q0 31-31 31H46q-31 0-31-31z', 'M46-75h208q31 0 31 31V4q-135 144-270 0v-48q0-31 31-31z'], seal: { y: 120, size: 92 },
  },
}
