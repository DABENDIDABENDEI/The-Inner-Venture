// AI 寫的東西整理成資料。格式不對的那幾則丟掉，被截斷時前面完整的照樣留著。

type Row = Record<string, unknown>
const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')
const list = (v: unknown): Row[] => (Array.isArray(v) ? v.filter((x): x is Row => !!x && typeof x === 'object') : [])
const count = (v: unknown, max: number): number => Math.min(max, Math.max(0, Math.round(Number(v)) || 0))

function attempt(text: string): Row | undefined {
  try {
    const data: unknown = JSON.parse(text)
    return data && typeof data === 'object' && !Array.isArray(data) ? data as Row : undefined
  } catch { return undefined }
}

/** 找出回覆裡的 JSON。寫到一半斷掉時，退回最後一個完整的物件再把括號補上。 */
export function looseJson(raw: string): Row {
  const text = raw.slice(Math.max(0, raw.indexOf('{')))
  const whole = attempt(text.slice(0, text.lastIndexOf('}') + 1))
  if (whole) return whole
  for (let end = text.lastIndexOf('}'); end > 0; end = text.lastIndexOf('}', end - 1)) {
    for (const tail of [']}', ']}]}']) {
      const data = attempt(text.slice(0, end + 1) + tail)
      if (data) return data
    }
  }
  return {}
}

export interface CrowdLine { name: string; bio: string; text: string; to: string }
export interface CrowdReply { lines: CrowdLine[]; likes: number; lookers: string[] }
const line = (r: Row): CrowdLine => ({ name: str(r.name, 20), bio: str(r.bio, 40), text: str(r.text, 160), to: str(r.to, 20) })
const lines = (v: unknown): CrowdLine[] => list(v).map(line).filter((l) => l.name && l.text)

export function parseCrowd(raw: string): CrowdReply {
  const data = looseJson(raw)
  const lookers = Array.isArray(data.lookers) ? data.lookers.map((x) => str(x, 20)).filter(Boolean).slice(0, 4) : []
  return { lines: lines(data.comments).slice(0, 6), likes: count(data.likes, 99), lookers }
}

export interface SquarePost { name: string; bio: string; topic: string; text: string; scene: string; likes: number; comments: CrowdLine[] }
export function parseSquare(raw: string): SquarePost[] {
  return list(looseJson(raw).posts)
    .map((r) => ({
      name: str(r.name, 20), bio: str(r.bio, 40), topic: str(r.topic, 6), text: str(r.text, 300), scene: str(r.scene, 60),
      likes: count(r.likes, 200), comments: lines(r.comments).slice(0, 4),
    }))
    .filter((p) => p.name && p.text)
}

const SCENE = /[【[](?:图|圖|photo)[】\]][:：\s]*(.+)/gi
/** 角色的動態可以另外寫【圖】畫面裡有什麼，分出來配一張小插圖。 */
export function splitScenes(raw: string): { text: string; scenes: string[] } {
  const scenes: string[] = []
  const text = raw.replace(SCENE, (_, what: string) => { scenes.push(what.trim().slice(0, 60)); return '' })
  return { text: text.replace(/\n{2,}/g, '\n').trim(), scenes: scenes.slice(0, 3) }
}
