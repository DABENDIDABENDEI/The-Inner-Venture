// 範例裡的他的手機。只屬於那張角色卡，別的角色從空的開始。
import { SAMPLE_CHARACTER } from '@/core/identity'
import type { StoredMemo } from '../logic/merge'
import type { PhoneRow } from '../types'

/** 幾天前的幾點幾分。 */
function ago(days: number, hour: number, minute = 0): number {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.setHours(hour, minute, 0, 0)
}
const mine = { characterId: SAMPLE_CHARACTER }
const him = (text: string) => ({ from: 'him' as const, text })
const them = (text: string) => ({ from: 'them' as const, text })

export const sampleMemos = (): StoredMemo[] => [
  { ...mine, id: 'm1', title: '她喜欢的', body: '布丁要焦糖的，不要芒果。\n下雨天会想听慢歌。\n怕黑，但不承认。', at: ago(20, 23, 10), pinned: true },
  { ...mine, id: 'm3', title: '下班买', body: '猫粮、牛奶、她说的那款护手霜', at: ago(1, 17, 40) },
  { ...mine, id: 'm2', title: '周年纪念', body: '订花（白色桔梗）\n写一张卡片，不要太肉麻\n她说想去海边', at: ago(6, 22, 5) },
]
export const samplePhones = (): PhoneRow[] => [{
  id: SAMPLE_CHARACTER,
  lock: { code: '0520', hint: '提示：你们第一次见面的日子', open: '0520，五月二十日，你们第一次见面。', give: '……好吧，告诉你就是了。' },
  look: { tone: 'dusk', wall: '海边的晚霞' },
  draft: { text: '今天也很想你。', old: ['今天', '今天路过你喜欢的那家店', '今天加班，不过'], at: ago(0, 0, 40) },
  usage: { at: ago(0, 0, 50), pickups: 63, note: '凌晨零点到一点，大部分时间都停在同一个对话里。', apps: [{ name: '消息', minutes: 124 }, { name: '相册', minutes: 41 }, { name: '音乐', minutes: 38 }, { name: '浏览器', minutes: 22 }] },
  shots: [
    { id: 'a1', what: '沙发上睡着的人，身上盖着灰色毯子', note: '她睡着的时候', at: ago(1, 22, 48) },
    { id: 'a2', what: '海边的晚霞，两个人的影子拉得很长', note: '一起看的晚霞', at: ago(3, 18, 32) },
    { id: 'a3', what: '暹罗猫把头伸进布丁碗里', note: '暹罗偷吃布丁', at: ago(5, 20, 15) },
    { id: 'a4', what: '便利贴上用圆珠笔画的小人', note: '她画的我', at: ago(9, 12, 6) },
    { id: 'a5', what: '夹在书里的旧车票', note: '第一次约会的车票', at: ago(40, 21, 30) },
    { id: 'a6', what: '雨夜的路口，伞边滴着水', at: ago(52, 23, 51) },
    { id: 'a7', what: '街灯下偷拍的侧脸，有点糊', at: ago(4, 21, 5), gone: 26, secret: '删了又恢复，来回三次。怕你看见，又舍不得。' },
  ],
  songs: [
    { id: 's1', name: '晴天', artist: '周杰伦', at: ago(0, 0, 20) },
    { id: 's2', name: '慢慢喜欢你', artist: '莫文蔚', at: ago(1, 23, 40) },
    { id: 's3', name: '小半', artist: '陈粒', at: ago(2, 22, 15) },
  ],
  bills: [
    { id: 'w1', what: '焦糖布丁 ×2', amount: -36, at: ago(1, 18, 20) },
    { id: 'w2', what: '护手霜', amount: -89, at: ago(1, 18, 2) },
    { id: 'w3', what: '花店 白色桔梗', amount: -128, at: ago(6, 15, 20) },
    { id: 'w4', what: '工资', amount: 9200, at: ago(8, 9, 0) },
  ],
  calls: [
    { id: 'p1', name: '妈妈', seconds: 0, at: ago(1, 19, 42), mail: '喂，是妈妈。你上次说她喜欢喝汤，我炖了一锅放冰箱，记得过来拿。没什么事，就这样。' },
    { id: 'p2', name: '花店', seconds: 74, at: ago(6, 15, 25), out: true },
    { id: 'p3', name: '小林', seconds: 1326, at: ago(3, 23, 10), out: true },
    { id: 'p4', name: '海边民宿', seconds: 208, at: ago(2, 12, 58), out: true },
  ],
  visits: [
    { id: 'b1', kind: 'search', text: '女朋友失眠怎么办', at: ago(1, 2, 13) },
    { id: 'b2', kind: 'search', text: '热可可怎么煮才好喝', at: ago(1, 2, 21) },
    { id: 'b3', kind: 'page', text: '海边民宿推荐 | 适合两个人的小镇', at: ago(2, 12, 40) },
    { id: 'b4', kind: 'search', text: '暹罗猫可以吃布丁吗', at: ago(5, 20, 17) },
    { id: 'b5', kind: 'search', text: '怎么写不肉麻的情书', at: ago(6, 22, 30) },
  ],
  chats: [
    { id: 'c1', name: '小林', seed: 3, at: ago(1, 21, 30), lines: [them('周末打球吗'), him('不了，要陪她'), them('……又是她'), { ...him('我是不是太黏人了'), gone: true }, him('嗯，一直都是她')] },
    { id: 'c2', name: '妈妈', seed: 5, at: ago(2, 19, 5), lines: [them('什么时候带她回来吃饭'), him('等她准备好')] },
    { id: 'c3', name: '花店', seed: 2, at: ago(6, 15, 12), lines: [him('白色桔梗，十二号下午送到'), them('好的，卡片写什么呢？'), him('我自己写')] },
  ],
}]
