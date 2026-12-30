// 邀請：他想和你一起做一件事（下棋、聽歌、約時間）。能邀什麼由各功能自己登記，這裡只管說明、卡片和還沒回應的那些。
import { loadRepo, type ChatAction, type ChatLinkContext, type ShareCard } from '@/core/feature'
import { formatDateTime, i18n } from '@/core/i18n'
import { inviteName, makeInvite, openInvites } from '@/core/links'
import type { ChatRepo } from '../data/repo'
import type { ChatMessage } from '../types'

const DAY = 86_400_000
const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`chat.invite.${key}`, args)

/** 一天內他發出、你還沒回應的。 */
export const pending = (messages: ChatMessage[], now = Date.now()): ChatMessage[] => messages.filter((m) => m.from === 'them' && m.share?.invite && !m.share.invite.state && now - m.at < DAY)
/** 同一件事還等著回應，就不再發一次。 */
export const asked = (messages: ChatMessage[], card: ShareCard, now = Date.now()): boolean => pending(messages, now).some(({ share }) => share!.invite!.key === card.invite?.key && share!.title === card.title)

async function talk(chatId: string): Promise<ChatMessage[]> {
  return (await (await loadRepo<ChatRepo>('chat')).getThread(chatId))?.messages ?? []
}
/** 現在能邀什麼、哪些還沒回應。 */
async function stateText({ chatId, userName: user }: ChatLinkContext): Promise<string> {
  const all = openInvites()
  const waiting = pending(await talk(chatId)).map((m) => `${inviteName(m.share!.invite!.key)}（${formatDateTime(new Date(m.at))}）`)
  return [
    `- ${all.filter((x) => !x.detail).map((x) => x.name).join('、')}`,
    ...all.filter((x) => x.detail).map((x) => `- ${x.name}｜${i18n.global.t(x.detail!)}`),
    ...(waiting.length ? [t('waiting', { user, list: waiting.join('、') })] : []),
  ].join('\n')
}

export const inviteActs: ChatAction[] = [{
  tag: 'invite', label: 'chat.invite.link', short: 'chat.invite.short', icon: 'sparkle', guide: 'chat.invite.guide', defaultOn: true, group: 'also',
  state: stateText,
  run: async (text, ctx) => {
    const card = await makeInvite(ctx, text)
    if (card && !asked(await talk(ctx.chatId), card)) ctx.post?.({ share: card })
    return false
  },
}]
/** 「＋」裡的「邀請」：不用寫細節就能邀的都列出來。 */
export async function myInvites(ctx: ChatLinkContext): Promise<ShareCard[]> {
  const cards = await Promise.all(openInvites().filter((x) => !x.needs).map((x) => makeInvite(ctx, x.name)))
  return cards.filter((x) => !!x)
}
