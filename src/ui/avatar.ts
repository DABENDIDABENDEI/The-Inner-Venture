// 沒有圖片時用的漸層。套組可以用 --avatar-1～6 換掉。
const GRADIENTS = [
  'radial-gradient(circle at 30% 30%, #C9D6FF 0, #5C78D6 55%, #1E2A5C 100%)',
  'linear-gradient(170deg, #FFF1DC 0%, #8FA6F0 55%, #2B3A78 100%)',
  'radial-gradient(circle at 70% 65%, #FFF4D6 0, #6F86D6 40%, #18224E 100%)',
  'linear-gradient(200deg, #3A4B8E 0%, #9FB6FF 60%, #E8F1FF 100%)',
  'radial-gradient(circle at 40% 75%, #FFE3BF 0, #7A8CE0 45%, #1B2550 100%)',
  'radial-gradient(circle at 60% 25%, #FFFFFF 0, #A8C0FF 25%, #2B3A78 85%)',
]
export function gradientOf(seed: number): string {
  const i = seed % GRADIENTS.length
  return `var(--avatar-${i + 1}, ${GRADIENTS[i]})`
}
