// 把寫在紙上的一段文字拆開：~~劃掉~~、==重點==，還有別人寫在旁邊的字。沒有成對的記號當成一般的字。純函式。
import type { Paragraph, Piece, SideNote } from './types'

function byMarks(line: string): Piece[] {
  const out: Piece[] = []
  let at = 0
  for (const m of line.matchAll(/~~(.+?)~~|==(.+?)==/g)) {
    if (m.index > at) out.push({ kind: 'text', text: line.slice(at, m.index) })
    out.push(m[1] === undefined ? { kind: 'mark', text: m[2] } : { kind: 'strike', text: m[1] })
    at = m.index + m[0].length
  }
  if (at < line.length) out.push({ kind: 'text', text: line.slice(at) })
  return out
}
/** 在這一行裡找到被註記的那幾個字。 */
function underline(pieces: Piece[], { id, quote }: SideNote): Piece[] | undefined {
  const i = quote ? pieces.findIndex((p) => p.kind !== 'quote' && p.text.includes(quote)) : -1
  if (i < 0) return
  const { kind, text } = pieces[i]
  const from = text.indexOf(quote!)
  const around = [{ kind, text: text.slice(0, from) }, { kind: 'quote' as const, text: quote!, note: id }, { kind, text: text.slice(from + quote!.length) }]
  return [...pieces.slice(0, i), ...around.filter((p) => p.text), ...pieces.slice(i + 1)]
}

/** rest：找不到原文的註記，放在整頁下面。 */
export function splitPage(text: string, notes: SideNote[] = []): { paragraphs: Paragraph[]; rest: SideNote[] } {
  const paragraphs: Paragraph[] = text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => ({ pieces: byMarks(l), notes: [] }))
  const rest = notes.filter((note) => !paragraphs.some((p) => {
    const pieces = underline(p.pieces, note)
    if (!pieces) return false
    p.pieces = pieces
    p.notes.push(note)
    return true
  }))
  return { paragraphs, rest }
}
/** 當成一般文字用的地方：念出來、放進小卡。劃掉的不要。 */
export const plainText = (text: string): string => text.replace(/~~.+?~~/g, '').replace(/==(.+?)==/g, '$1').replace(/\n{2,}/g, '\n').trim()
