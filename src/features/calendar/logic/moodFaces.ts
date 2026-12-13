// 心情表情：日期數字當鼻子，上面兩筆是眼睛、下面一筆是嘴（座標系 41×48，和日期格子一樣大）。
import type { Mood } from '../types'

export const MOOD_ORDER: Mood[] = ['happy', 'excited', 'calm', 'love', 'tired', 'sad', 'angry']

export const MOOD_FACES: Record<Mood, string> = {
  happy: 'M10 13q3-4 6 0M25 13q3-4 6 0M14 37q6.5 6 13 0',
  excited: 'M10 9l5 3-5 3M31 9l-5 3 5 3M14 36q6.5 7 13 0z',
  calm: 'M10 12h6M25 12h6M16 39h9',
  love: 'M10 13q3-3 6 0M25 13q3-3 6 0M7 31h3M31 31h3M17 38q3.5 3 7 0M34 4.5c-1-1.5-3.3-.4-2.4 1.4L34 8.4l2.4-2.5c.9-1.8-1.4-2.9-2.4-1.4z',
  tired: 'M10 11q3 3 6 0M25 11q3 3 6 0M11 13.5l-1 2M15 13.5l1 2M26 13.5l-1 2M30 13.5l1 2M19 38.5q1.5 2 3 0',
  sad: 'M10 11q3 2.5 6 .5M25 11.5q3 2 6-.5M15 41q5.5-5 11 0M33 16v3',
  angry: 'M10 9l6 3M31 9l-6 3M14 40l4-3 3 3 3-3 4 3',
}
