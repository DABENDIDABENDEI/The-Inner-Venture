import type { SpaceRepo } from './repo'
import type { SpaceComment, SpacePost, SpaceProfile } from '../types'

const profile: SpaceProfile = { him: { name: '他', seed: 1 }, me: { name: '波斯小猫猫', seed: 4 }, sign: '今天也有好好想你', visitors: 1314 }

const posts: SpacePost[] = [
  {
    id: 'p1', author: 'him', text: '下班路上的天空，颜色很像你上次说的那首歌。', photos: [1, 3], time: '18:42', likes: 12, liked: true,
    comments: [
      { id: 'c1', author: 'me', text: '是《雾里》吗！', time: '18:50' },
      { id: 'c2', author: 'him', text: '嗯，所以拍下来给你看。', time: '18:51' },
    ],
  },
  { id: 'p2', author: 'me', text: '失眠第三天，数了好多只羊，最后一只长得像他。', photos: [], time: '昨天 02:14', likes: 3, liked: false, comments: [{ id: 'c3', author: 'him', text: '那只羊叫你早点睡。', time: '昨天 02:20' }] },
  { id: 'p3', author: 'him', text: '买了你喜欢的那家布丁，冰箱第二层。', photos: [5], time: '周三 21:07', likes: 8, liked: false, comments: [] },
  { id: 'p4', author: 'me', text: '雨天、热可可、一首循环了一下午的歌。', photos: [0, 2, 4], time: '周一 16:30', likes: 21, liked: true, comments: [] },
]

const REPLIES = ['看到了。', '你今天也很可爱。', '等我下班。', '嗯，我也是。']
const copy = (p: SpacePost): SpacePost => ({ ...p, photos: [...p.photos], comments: p.comments.map((c) => ({ ...c })) })
const find = (id: string): SpacePost => {
  const p = posts.find((x) => x.id === id)
  if (!p) throw new Error('not found')
  return p
}
const now = (): string => new Date().toTimeString().slice(0, 5)

const repo: SpaceRepo = {
  async profile() { return { ...profile, him: { ...profile.him }, me: { ...profile.me } } },
  async feed() { return posts.map(copy) },
  async get(id) { const p = posts.find((x) => x.id === id); return p && copy(p) },
  async publish(text, photos) {
    const p: SpacePost = { id: `p${Date.now()}`, author: 'me', text, photos, time: now(), likes: 0, liked: false, comments: [] }
    posts.unshift(p)
    return copy(p)
  },
  async toggleLike(id) {
    const p = find(id)
    p.liked = !p.liked
    p.likes += p.liked ? 1 : -1
    return copy(p)
  },
  async comment(id, text) {
    const c: SpaceComment = { id: `c${Date.now()}`, author: 'me', text, time: now() }
    find(id).comments.push(c)
    return { ...c }
  },
  async awaitReply(id) {
    await new Promise((r) => setTimeout(r, 1200))
    const p = find(id)
    const c: SpaceComment = { id: `c${Date.now()}`, author: 'him', text: REPLIES[p.comments.length % REPLIES.length], time: now() }
    p.comments.push(c)
    return { ...c }
  },
  async remove(id) {
    const i = posts.findIndex((x) => x.id === id)
    if (i >= 0) posts.splice(i, 1)
  },
}

export default repo
