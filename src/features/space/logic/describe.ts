// 把一則動態說給 AI 聽：文字以外的照片、心情、地點、附上的東西也要講到。
import { i18n } from '@/core/i18n'
import type { ShareCard } from '@/core/feature'
import type { SpacePost } from '../types'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`space.${key}`, args)
export const clip = (s: string, max: number): string => (s.length > max ? `${s.slice(0, max)}…` : s)

export function describe(post: SpacePost): string {
  return [
    post.text,
    ...(post.scenes ?? []).map((what) => t('ai.scene', { what })),
    post.images?.length ? t('ai.photos', { n: post.images.length }) : '',
    post.mood ? t('ai.mood', { mood: t(`moods.${post.mood}`) }) : '',
    post.place ? t('ai.place', { place: post.place }) : '',
    post.card ? post.card.text : '',
  ].filter(Boolean).join('\n')
}

export function commentText(post: SpacePost, max = 20): string {
  const name = (id?: string): string | undefined => post.comments.find((c) => c.id === id)?.who.name
  const lines = post.comments.slice(-max).map((c) => {
    const to = name(c.replyTo)
    return `${to ? t('ai.to', { name: c.who.name, to }) : c.who.name}：${c.text}`
  })
  return lines.join('\n') || t('noComments')
}

/** 帶去聊天的小卡。 */
export const toCard = (post: SpacePost): ShareCard => ({
  title: t('links.cardTitle', { name: post.who.name }), note: clip(post.text || post.scenes?.[0] || t('photoOnly'), 60), seed: post.who.seed,
  text: t('links.shareText', { name: post.who.name, text: describe(post) }), link: { feature: 'space', screen: 'post', query: { id: post.id } },
})
