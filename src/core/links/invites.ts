// 邀請和「正在一起」：從每個開著的功能收集可以一起做的事，做成聊天裡的邀請卡；和現在正在一起做什麼。
import { installed, isUsable, type ChatLinkContext, type InviteDef, type NowItem, type ShareCard } from '@/core/feature'
import { i18n } from '@/core/i18n'

const t = (key: string): string => i18n.global.t(key)
export interface OpenInvite extends InviteDef { key: string; name: string }

export const openInvites = (): OpenInvite[] => installed.value.flatMap((f) => (f.chat?.invites && isUsable(f.id) ? f.chat.invites.map((x) => ({ ...x, key: `${f.id}/${x.id}`, name: t(x.label) })) : []))
/** 卡片上寫的是哪一種邀請。功能停用以後也叫得出名字。 */
export function inviteName(key: string): string {
  const [feature, id] = key.split('/')
  const def = installed.value.find((f) => f.id === feature)?.chat?.invites?.find((x) => x.id === id)
  return def ? t(def.label) : ''
}

const bare = (s: string): string => s.toLowerCase().replace(/[\s「」《》"'（）()]/g, '')
/** 他寫的「名稱｜細節」。名稱多寫或少寫幾個字也認得。 */
function find(text: string): { def?: OpenInvite; detail: string } {
  const [name, ...rest] = text.split(/\s*[｜|\n]\s*/)
  const all = openInvites()
  const want = bare(name)
  const def = all.find((x) => bare(x.name) === want || x.id === want) ?? (want ? all.filter((x) => want.includes(bare(x.name)) || bare(x.name).includes(want)).sort((a, b) => b.name.length - a.name.length)[0] : undefined)
  return { def, detail: rest.join(' ').trim().slice(0, 80) }
}
/** 做成邀請卡。名稱對不上、缺細節或現在不能邀，就沒有。 */
export async function makeInvite(ctx: ChatLinkContext, text: string): Promise<ShareCard | undefined> {
  const { def, detail } = find(text)
  if (!def || (def.needs && !detail)) return
  const card = await def.card(ctx, detail)
  return card && { icon: def.icon, ...card, invite: { key: def.key, ...(detail ? { detail } : {}) } }
}
/** 答應以後要先做的事。功能已經停用就什麼都不做。 */
export async function acceptInvite(ctx: ChatLinkContext, { invite }: ShareCard): Promise<void> {
  await openInvites().find((x) => x.key === invite?.key)?.accept?.(ctx, invite?.detail ?? '')
}

/** 你們正在一起做的事。某個功能讀不到資料時跳過。 */
export async function togetherNow(ctx: ChatLinkContext): Promise<(NowItem & { key: string })[]> {
  if (!ctx.characterId) return []
  const list = installed.value.flatMap((f) => (isUsable(f.id) ? (f.chat?.now ?? []).map((x) => ({ key: `${f.id}/${x.id}`, build: x.build })) : []))
  const found = await Promise.all(list.map(async ({ key, build }) => {
    const item = await build(ctx).catch((err) => { console.warn('[links] now failed', key, err); return undefined })
    return item && { ...item, key }
  }))
  return found.filter((x) => !!x)
}
