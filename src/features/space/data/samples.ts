import { SAMPLE_CHARACTER, SAMPLE_ME } from '@/core/identity'
import type { StoredPost } from '../types'

const characterId = SAMPLE_CHARACTER
const personaId = SAMPLE_ME
export const POSTS: StoredPost[] = [
  {
    id: 'p1', author: 'him', characterId, text: '下班路上的天空，颜色很像你上次说的那首歌。', photos: [1, 3], time: '18:42', likes: 12, liked: true,
    comments: [
      { id: 'c1', author: 'me', personaId, text: '是《雾里》吗！', time: '18:50' },
      { id: 'c2', author: 'him', characterId, text: '嗯，所以拍下来给你看。', time: '18:51' },
    ],
  },
  { id: 'p2', author: 'me', personaId, text: '失眠第三天，数了好多只羊，最后一只长得像他。', photos: [], time: '昨天 02:14', likes: 3, liked: false, comments: [{ id: 'c3', author: 'him', characterId, text: '那只羊叫你早点睡。', time: '昨天 02:20' }] },
  { id: 'p3', author: 'him', characterId, text: '买了你喜欢的那家布丁，冰箱第二层。', photos: [5], time: '周三 21:07', likes: 8, liked: false, comments: [] },
  { id: 'p4', author: 'me', personaId, text: '雨天、热可可、一首循环了一下午的歌。', photos: [0, 2, 4], time: '周一 16:30', likes: 21, liked: true, comments: [] },
]
export const REPLIES = ['看到了。', '你今天也很可爱。', '等我下班。', '嗯，我也是。']
