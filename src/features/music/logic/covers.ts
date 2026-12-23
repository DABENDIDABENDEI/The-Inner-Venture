// 封面和頭像的漸層（設計稿裡的那幾種）。用編號挑，超出範圍就繞回來。套組可以用 --cover-1～8 換掉。
export const COVERS = [
  'radial-gradient(circle at 40% 75%, #FFD6E8 0, #7A8CE0 45%, #1B2550 100%)',
  'radial-gradient(circle at 30% 30%, #C9D6FF 0, #5C78D6 55%, #1E2A5C 100%)',
  'linear-gradient(170deg, #FFE3EE 0%, #8FA6F0 55%, #2B3A78 100%)',
  'linear-gradient(200deg, #3A4B8E 0%, #9FB6FF 60%, #E8F1FF 100%)',
  'radial-gradient(circle at 60% 25%, #FFFFFF 0, #A8C0FF 25%, #2B3A78 85%)',
  'radial-gradient(circle at 70% 65%, #FFF4D6 0, #6F86D6 40%, #18224E 100%)',
  'radial-gradient(circle at 35% 40%, #FFE3EE 0, #C6A6E8 40%, #2B3A78 100%)',
  'radial-gradient(circle at 35% 40%, #FFE3EE 0, #C6A6E8 40%, #2B3A78 100%)',
] as const

export function coverOf(n: number): string {
  const i = ((Math.trunc(n) % COVERS.length) + COVERS.length) % COVERS.length
  return `var(--cover-${i + 1}, ${COVERS[i]})`
}
