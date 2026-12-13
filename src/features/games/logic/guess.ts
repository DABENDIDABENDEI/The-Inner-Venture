// 猜詞的判斷：去掉空白和標點、全形轉半形、英文不分大小寫。
export function normalize(s: string): string {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]/gu, '')
}

export function isCorrect(input: string, answer: string): boolean {
  const a = normalize(answer)
  return a.length > 0 && normalize(input) === a
}

/** 提示格子：答對的位置顯示字，其他用空格。 */
export function revealSlots(input: string, answer: string): (string | null)[] {
  const a = [...normalize(answer)]
  const b = [...normalize(input)]
  return a.map((ch, i) => (b[i] === ch ? ch : null))
}
