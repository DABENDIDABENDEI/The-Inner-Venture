// 用文字寫的照片：看文字裡有什麼，挑一張簡單的小圖。排在前面的先比對（「水獭」是動物，不是水）。
/** 照文字算一個固定的數字：同樣的字每次都一樣。 */
export const hashOf = (s: string): number => [...s].reduce((n, ch) => (n * 31 + ch.codePointAt(0)!) % 9973, 7)

export const SCENES = ['animal', 'drink', 'food', 'music', 'rain', 'night', 'sea', 'sky', 'plant', 'window', 'town', 'note', 'hill'] as const
export type Scene = (typeof SCENES)[number]

const WORDS: [Scene, RegExp][] = [
  ['animal', /猫|貓|狗|兔|鸟|鳥|獭|獺|仓鼠|倉鼠|尾巴|爪|毛茸茸/],
  ['drink', /茶|咖啡|可可|牛奶|奶昔|汤|湯|酒|杯/],
  ['food', /饭|飯|菜|布丁|蛋糕|面包|麵包|甜点|甜點|水果|早餐|晚餐|便当|便當|火锅|火鍋/],
  ['music', /唱片|收音机|收音機|耳机|耳機|吉他|钢琴|鋼琴|歌/],
  ['rain', /雨|伞|傘/],
  ['night', /夜|月亮|月光|星(?!期)|灯|燈|烟火|煙火|凌晨/],
  ['sea', /海|水|河|湖|沙滩|沙灘|鱼|魚|泳/],
  ['sky', /傍晚|夕|晚霞|黄昏|黃昏|云|雲|天空/],
  ['plant', /花|草|树|樹|叶|葉|盆栽|公园|公園/],
  ['window', /阳光|陽光|太阳|太陽|窗|早晨|清晨/],
  ['town', /街|楼|樓|店|桥|橋|路|车|車|站/],
  ['note', /纸|紙|便利贴|便利貼|信|书|書|笔|筆|本子/],
]
/** 看不出來、或只有舊資料的編號時用的。 */
const PLAIN: Scene[] = ['sky', 'night', 'sea', 'plant', 'window', 'hill']

export const sceneOf = (what: string): Scene => WORDS.find(([, word]) => word.test(what))?.[0] ?? PLAIN[hashOf(what) % PLAIN.length]
export const plainScene = (n: number): Scene => PLAIN[Math.abs(n) % PLAIN.length]
