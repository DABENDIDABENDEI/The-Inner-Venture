import { aiReady } from '@/core/ai'
import { getMainCharacter, getMe, listCharacters } from '@/core/identity'
import { i18n } from '@/core/i18n'
import { speakAs } from '@/core/prompt'
import { collection, newId } from '@/core/storage'
import type { SpaceRepo } from './repo'
import type { SpacePerson, SpacePost, StoredComment, StoredPost } from '../types'
import { POSTS, REPLIES } from './samples'

const db = collection<StoredPost>('space_posts', POSTS, () => undefined)
type Who = (x: { author: 'him' | 'me'; characterId?: string }) => SpacePerson

/** 角色卡刪掉以後，他留下的動態還在，只是認不出是誰。 */
async function whoIs(): Promise<Who> {
  const [cards, me] = await Promise.all([listCharacters(), getMe()])
  return ({ author, characterId }) => {
    if (author === 'me') return { name: me?.name ?? '', seed: me?.seed ?? 4 }
    const card = cards.find((c) => c.id === characterId)
    return card ? { name: card.name, seed: card.seed, avatarId: card.avatarId } : { name: i18n.global.t('space.someone'), seed: 1 }
  }
}
const show = (p: StoredPost, who: Who): SpacePost => ({ ...p, who: who(p), comments: p.comments.map((c) => ({ ...c, who: who(c) })) })

function edit(id: string, change: (p: StoredPost) => void): Promise<StoredPost> {
  return db.update((rows) => {
    const p = rows.find((x) => x.id === id)
    if (!p) throw new Error('not found')
    change(p)
    return p
  })
}
async function addPost(input: Pick<StoredPost, 'author' | 'characterId' | 'text' | 'photos'>): Promise<StoredPost> {
  const p: StoredPost = { ...input, id: newId(), time: '', at: Date.now(), likes: 0, liked: false, comments: [] }
  return db.update((rows) => { rows.unshift(p); return p })
}
async function addComment(id: string, input: Pick<StoredComment, 'author' | 'characterId' | 'text'>) {
  const c: StoredComment = { ...input, id: newId(), time: '', at: Date.now() }
  await edit(id, (p) => { p.comments.push(c) })
  return { ...c, who: (await whoIs())(c) }
}

function task(post: SpacePost): string {
  const lines = post.comments.map((c) => `${c.who.name}：${c.text}`)
  return i18n.global.t('space.ask', { name: post.who.name, text: post.text, comments: lines.join('\n') || i18n.global.t('space.noComments') })
}

const repo: SpaceRepo = {
  async profile() {
    const [him, me] = await Promise.all([getMainCharacter(), getMe()])
    return {
      him: { name: him?.name ?? '', seed: him?.seed ?? 1, avatarId: him?.avatarId }, me: { name: me?.name ?? '', seed: me?.seed ?? 4 },
      sign: '今天也有好好想你', visitors: 1314,
    }
  },
  async feed() {
    const [rows, who] = await Promise.all([db.list(), whoIs()])
    return rows.map((p) => show(p, who))
  },
  async get(id) { return (await repo.feed()).find((p) => p.id === id) },
  async publish(text, photos) { return show(await addPost({ author: 'me', text, photos: [...photos] }), await whoIs()) },
  async publishAs(characterId, text) { await addPost({ author: 'him', characterId, text, photos: [] }) },
  async toggleLike(id) {
    const p = await edit(id, (x) => {
      x.liked = !x.liked
      x.likes += x.liked ? 1 : -1
    })
    return show(p, await whoIs())
  },
  comment: (id, text) => addComment(id, { author: 'me', text }),
  async awaitReply(id) {
    const post = await repo.get(id)
    const characterId = post?.characterId ?? (await getMainCharacter())?.id
    if (!post || !characterId) throw new Error('Nobody to reply')
    if (!aiReady.value) await new Promise((r) => setTimeout(r, 1200))
    const text = aiReady.value ? (await speakAs(characterId, task(post))).replace(/\n+/g, ' ') : REPLIES[post.comments.length % REPLIES.length]
    if (!text) throw new Error('Empty reply')
    return addComment(id, { author: 'him', characterId, text })
  },
  remove: (id) => db.update((rows) => {
    const i = rows.findIndex((x) => x.id === id)
    if (i >= 0) rows.splice(i, 1)
  }),
}

export default repo
