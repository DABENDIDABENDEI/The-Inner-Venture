// 排隊：公開音源一次只能問一個，同時送兩個就會被擋。要播的歌先問，歌詞最後。
// 同一種用途（slot）只留最新的：換了搜尋的字、跳到別首歌，之前那個就不等了。
export type Slot = 'url' | 'search' | 'lyric' | 'list'
const ORDER: Slot[] = ['url', 'search', 'list', 'lyric']

interface Job { slot: Slot; stop: AbortController; go: () => Promise<void>; drop: () => void }

export function makeLine() {
  let waiting: Job[] = []
  let now: Job | undefined
  let starting = false

  function next(): void {
    waiting.sort((a, b) => ORDER.indexOf(a.slot) - ORDER.indexOf(b.slot))
    now = waiting.shift()
    void now?.go().finally(next)
  }
  /** 等這一輪都排好才開始：按下播放時歌詞和網址是一起來的，要讓網址先。 */
  function start(): void {
    if (now || starting) return
    starting = true
    queueMicrotask(() => {
      starting = false
      if (!now) next()
    })
  }
  function replace(slot: Slot): void {
    if (now?.slot === slot) now.stop.abort()
    for (const job of waiting) if (job.slot === slot) job.drop()
    waiting = waiting.filter((x) => x.slot !== slot)
  }
  return function inLine<T>(slot: Slot, run: (signal: AbortSignal) => Promise<T>): Promise<T> {
    // 開歌單可以好幾個一起等，其他的只要最新的。
    if (slot !== 'list') replace(slot)
    return new Promise<T>((resolve, reject) => {
      const stop = new AbortController()
      waiting.push({ slot, stop, go: () => run(stop.signal).then(resolve, reject), drop: () => reject(new DOMException('replaced', 'AbortError')) })
      start()
    })
  }
}
