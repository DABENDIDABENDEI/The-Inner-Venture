// 回覆裡的標籤：<post>…</post> 這類交給功能處理，思考過程直接丟掉，剩下的才是氣泡文字。
const THINK = /<(think|thinking)>[\s\S]*?(<\/\1>|$)/gi

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export function parseReply(raw: string, tags: string[]): { text: string; found: { tag: string; text: string }[] } {
  const found: { tag: string; text: string }[] = []
  let text = raw.replace(THINK, '')
  if (tags.length) {
    const names = tags.map(escape).join('|')
    text = text.replace(new RegExp(`<(${names})>([\\s\\S]*?)</\\1>`, 'gi'), (_, tag: string, body: string) => {
      found.push({ tag: tag.toLowerCase(), text: body.trim() })
      return ''
    })
    // 還在串流或模型忘了收尾：沒關起來的標籤也先藏著。
    text = text.replace(new RegExp(`</?(${names})>[\\s\\S]*$`, 'i'), '').replace(/<\/?[a-z]*$/i, '')
  }
  return { text: text.replace(/\n{3,}/g, '\n\n').trim(), found }
}
