// 用 OpenCC（簡體 → 台灣繁體＋用語）從 zh-CN.json 產生 zh-TW.json 的初稿。
// 已經存在的繁體條目不覆蓋（那些是人工檢查過的）；只補缺的 key。產生後要逐條檢查用詞。
// 用法：node scripts/gen-zh-tw.mjs [--force]   --force 會整份重新轉換
import fs from 'node:fs'
import path from 'node:path'
import * as OpenCC from 'opencc-js'

const convert = OpenCC.Converter({ from: 'cn', to: 'twp' })
const force = process.argv.includes('--force')

// OpenCC 轉不好或語氣不對的詞，轉換後再修一次。
const FIXES = [
  ['天后', '天後'], ['併傳送', '並傳送'],
  ['回復建議', '回覆建議'],
  ['提示片語', '提示詞組'],
  ['屏幕', '螢幕'], ['主屏幕', '主畫面'], ['組件', '組件'], ['設置', '設定'], ['默認', '預設'],
  ['視頻', '影片'], ['消息', '訊息'], ['信息', '訊息'], ['簡訊', '短信'], ['音頻', '音訊'],
  ['加載', '載入'], ['保存', '儲存'], ['網絡', '網路'], ['文件夾', '資料夾'], ['數據', '資料'],
  ['聊天后', '聊天後'], ['平臺', '平台'], ['計劃', '計畫'], ['周{weekday}', '週{weekday}'], ['條評論', '則留言'], ['條未讀', '則未讀'], ['條新訊息', '則新訊息'], ['周{w}', '週{w}'], ['解除拉黑', '解除封鎖'], ['條訊息', '則訊息'], ['條短信', '則短信'], ['賬號', '帳號'], ['賬單', '帳單'], ['繫結', '綁定'], ['寬屏', '寬螢幕'], ['主螢幕', '主畫面'], ['這條', '這則'], ['迴圈播放', '循環播放'], ['播放列表', '播放清單'], ['按加入時間', '依加入時間'], ['元件', '組件'], ['自定義', '自訂'], ['全域性', '全局'], ['自訂專案', '自訂項目'], ['居中', '置中'], ['釋出', '發布'], ['條留言', '則留言'], ['條動態', '則動態'], ['這臺', '這台'], ['雲盤', '雲端硬碟'], ['點贊', '按讚'],
  ['發件人', '寄件人'], ['身份', '身分'], ['拉黑', '封鎖'], ['當前', '目前'], ['字型大小', '字體大小'], ['已應用「', '已套用「'], ['應用到', '套用到'], ['應用範圍', '套用範圍'], ['應用物件', '套用對象'],
  ['畫素', '像素'], ['點選', '點擊'], ['檢視', '查看'], ['新增到桌面', '加入桌面'], ['新增到收藏夾', '加入收藏夾'], ['獲取', '取得'], ['許可權', '權限'], ['引數', '參數'], ['所選專案', '所選項目'], ['其他專案', '其他項目'],
  ['電臺', '電台'], ['溼', '濕'], ['漸變', '漸層'], ['示例', '範例'], ['新建', '新增'], ['關鍵詞', '關鍵字'], ['顏色和字型', '顏色和字體'], ['通過是非題', '透過是非題'], ['發送', '傳送'], ['最大回復', '最大回覆'],
  ['查詢重複', '尋找重複'], ['願望單', '願望清單'], ['每條使用者訊息', '每則使用者訊息'], ['條新通知', '則新通知'], ['次訪問', '次瀏覽'], ['睏倦', '想睡'], ['模型列表', '模型清單'], ['選中', '選取'], ['自制', '自製'],
  ['搜索', '搜尋'], ['點擊一條即可', '點擊一則即可'], ['新增到表情包', '加入表情包'], ['新增到「我的表情」', '加入「我的表情」'], ['新增到主畫面', '加入主畫面'], ['點擊「新增」', '點擊「加入」'], ['加入主畫面」，按步驟操作。新增後', '加入主畫面」，按步驟操作。加入後'], ['全屏', '全螢幕'], ['安裝應用」', '安裝應用程式」'], ['賬', '帳'], ['充值', '儲值'],
  ['鏈接', '連結'], ['粘貼', '貼上'], ['迴圈', '循環'], ['音樂臺', '音樂台'], ['兩臺', '兩台'], ['訪問令牌', '存取令牌'], ['訪問資料夾', '存取資料夾'], ['二維碼', ' QR Code '],
  ['隻影響', '只影響'], ['隻會', '只會'], ['番茄鍾', '番茄鐘'], ['圖標', '圖示'], ['多臺', '多台'], ['一臺', '一台'], ['每回復', '每回覆'], ['只回復', '只回覆'],
]

function fix(text) {
  let out = convert(text)
  for (const [a, b] of FIXES) out = out.split(a).join(b)
  // QR Code 前後的空格不重複，也不留在標點旁邊和句子頭尾。
  return out.replace(/ {2,}QR Code/g, ' QR Code').replace(/QR Code {2,}/g, 'QR Code ').replace(/QR Code (?=[，。、；：…）」]|$)/g, 'QR Code').replace(/^ QR Code/, 'QR Code')
}

function walk(obj, existing) {
  if (typeof obj === 'string') return typeof existing === 'string' && !force ? existing : fix(obj)
  const out = {}
  for (const [k, v] of Object.entries(obj)) out[k] = walk(v, existing?.[k])
  return out
}

function findLocaleDirs(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (!entry.isDirectory()) continue
    if (entry.name === 'locales') acc.push(full)
    else if (entry.name !== 'node_modules') findLocaleDirs(full, acc)
  }
  return acc
}

for (const dir of findLocaleDirs('src')) {
  const cnFile = path.join(dir, 'zh-CN.json')
  const twFile = path.join(dir, 'zh-TW.json')
  if (!fs.existsSync(cnFile)) continue
  const cn = JSON.parse(fs.readFileSync(cnFile, 'utf8'))
  const tw = fs.existsSync(twFile) ? JSON.parse(fs.readFileSync(twFile, 'utf8')) : undefined
  fs.writeFileSync(twFile, JSON.stringify(walk(cn, tw), null, 2) + '\n')
  console.log('wrote', twFile)
}
