// 打開時先放的範例：主頁、動態、路人。時間照打開的那一刻往前推，看起來才像剛發生。
import { SAMPLE_CHARACTER, SAMPLE_ME } from '@/core/identity'
import type { Passer, StoredHome, StoredPost } from '../types'

const characterId = SAMPLE_CHARACTER
const personaId = SAMPLE_ME
const MIN = 60_000
const ago = (min: number): number => Date.now() - min * MIN
const npc = (passerId: string) => ({ author: 'passer' as const, passerId })
const base = { photos: [], time: '', liked: false, comments: [] }

export const PEOPLE: Passer[] = [
  { id: 'n1', name: '图书馆三楼靠窗', bio: '考研第二年，快在书架中间长出鳃了', seed: 5 },
  { id: 'n2', name: '楼下的便利店', bio: '夜班店员，茶叶蛋是我煮的', seed: 1, followed: true },
  { id: 'n3', name: '海边捡瓶子的人', bio: '每天早上五点半，退潮之后', seed: 3 },
  { id: 'n4', name: '两只猫一个娃', bio: '家里最吵的不是娃', seed: 4 },
  { id: 'n5', name: '薄荷汽水不加冰', bio: '失眠界的老前辈', seed: 2 },
  { id: 'n6', name: '一颗很慢的星', bio: '拍云，也拍等红灯的人', seed: 0 },
  { id: 'n7', name: '钩针小满', bio: '钩什么都会歪一点点', seed: 4 },
  { id: 'n8', name: '周五什么时候来', bio: '会计，靠冰美式活着', seed: 1 },
]
export const HOMES: StoredHome[] = [{
  id: SAMPLE_ME, sign: '今天也有好好想你', cover: 0, visitors: 1311,
  visits: [{ author: 'him', characterId, at: ago(3) }, { ...npc('n5'), at: ago(26) }, { ...npc('n2'), at: ago(94) }],
}]

const CLASSIC: StoredPost[] = [
  {
    id: 'p1', author: 'him', characterId, text: '下班路上的天空，颜色很像你上次说的那首歌。', photos: [], scenes: ['天桥上看出去的傍晚，云压得很低', '同一片天空，晚了三分钟，路灯刚亮'], time: '18:42', likes: 12, liked: true, place: '天桥上',
    likers: [npc('n6'), npc('n2')],
    comments: [
      { id: 'c1', author: 'me', personaId, text: '是《雾里》吗！', time: '18:50' },
      { id: 'c2', author: 'him', characterId, text: '嗯，所以拍下来给你看。', time: '18:51', replyTo: 'c1' },
      { id: 'c4', ...npc('n6'), text: '同一朵云！我在河对岸也拍到了。', time: '19:20' },
    ],
  },
  {
    id: 'p2', author: 'me', personaId, text: '失眠第三天，数了好多只羊，最后一只长得像他。', photos: [], time: '昨天 02:14', likes: 3, liked: false, mood: 'sleepy', paper: 'lilac',
    likers: [{ author: 'him', characterId }, npc('n5')],
    comments: [
      { id: 'c3', author: 'him', characterId, text: '那只羊叫你早点睡。', time: '昨天 02:20' },
      { id: 'c5', ...npc('n5'), text: '前辈建议：别数了，跟羊聊天比较快睡着。', time: '昨天 02:31' },
    ],
  },
  { id: 'p3', author: 'him', characterId, text: '买了你喜欢的那家布丁，冰箱第二层。', photos: [], scenes: ['冰箱第二层，两个布丁并排，便利贴上写着「左边是你的」'], time: '周三 21:07', likes: 8, liked: false, comments: [] },
  { id: 'p4', author: 'me', personaId, text: '雨天、热可可、一首循环了一下午的歌。', photos: [], scenes: ['雨打在窗上，外面的树糊成一片', '一杯还在冒热气的可可'], time: '周一 16:30', likes: 21, liked: true, mood: 'joy', place: '窗边', comments: [] },
]
const SQUARE: StoredPost[] = [
  {
    ...base, id: 'q1', ...npc('n2'), topic: '日常', at: ago(6), likes: 34, crowd: { n: 18, from: ago(6), over: 40 * MIN },
    text: '夜班第四天，有个女生每天来买一瓶热牛奶。今天她说考上了。送了她一颗茶叶蛋。',
    comments: [
      { id: 'd1', ...npc('n1'), text: '看得我也想去你那里买牛奶。', time: '', at: ago(4) },
      { id: 'd2', ...npc('n2'), text: '来，蛋管够。', time: '', at: ago(2), replyTo: 'd1' },
    ],
  },
  {
    ...base, id: 'q2', ...npc('n3'), topic: '捡到的', at: ago(41), likes: 57, scenes: ['退潮后的沙滩，一个玻璃瓶，瓶口系着蓝色的线'],
    text: '瓶子里的纸条写着「今天也辛苦了」。不知道是写给谁的，先替大家收下。',
    comments: [{ id: 'd3', ...npc('n8'), text: '收到了，谢谢，刚好今天很需要。', time: '', at: ago(30) }],
  },
  { ...base, id: 'q3', ...npc('n4'), topic: '吐槽', at: ago(88), likes: 102, paper: 'lemon', text: '猫把我的口红叼进鱼缸了。鱼现在气色很好。' },
  {
    ...base, id: 'q4', ...npc('n1'), topic: '求助', at: ago(133), likes: 6, text: '有没有人知道哪里的自习室可以待到半夜，不赶人、有热水就好。',
    comments: [{ id: 'd4', ...npc('n2'), text: '我们店里靠窗有两个位子，来的话算你热水免费。', time: '', at: ago(120) }],
  },
]
export const POSTS: StoredPost[] = [
  ...SQUARE, CLASSIC[0],
  { ...base, id: 'p5', author: 'him', characterId: 'c3', text: '喵。（今天的太阳在第三块地砖）', scenes: ['客厅地板上一块方方的阳光，中间压着一条尾巴'], time: '11:20', likes: 40, likers: [npc('n4')] },
  CLASSIC[1],
  { ...base, id: 'p6', author: 'him', characterId: 'c2', text: '剧本写到第三幕，主角终于说了实话。我还没有。', paper: 'night', mood: 'blank', time: '昨天 23:48', likes: 9 },
  CLASSIC[2], CLASSIC[3],
]
