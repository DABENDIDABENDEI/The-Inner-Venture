// 聊天室裡的人：每句話是誰說的、名字要不要寫、點頭像看誰、拍一拍、打「@」提及。一對一和群聊共用。
import { computed, onUnmounted, ref, shallowRef, watch, type Ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { callMember } from '@/core/prompt'
import type { ChatRepo } from '../data/repo'
import { mentionAt, mentionHits, whoIs } from '../logic/group'
import type { ChatContact, ChatMessage, Member, NewMessage } from '../types'
import { useEventText } from './useEventText'

interface Room {
  id: Ref<string>; contact: Ref<ChatContact | undefined>; messages: Ref<ChatMessage[]>
  act: (run: (r: ChatRepo) => Promise<unknown>) => Promise<boolean>; send: (msg: Omit<NewMessage, 'from'>) => Promise<boolean>
}
type Row = { message: ChatMessage; stamp?: string }
const SHAKE = 600

/** 剛被拍的那位：頭像晃一下；被拍的是你時手機也震一下。 */
function useShake(messages: Ref<ChatMessage[]>) {
  const shaking = ref('')
  let timer: ReturnType<typeof setTimeout> | undefined
  watch(() => messages.value.at(-1), (last, before) => {
    if (!before || last?.id === before.id) return
    const poke = messages.value.slice(messages.value.findIndex((m) => m.id === before.id) + 1).filter((m) => m.event?.kind === 'poke').at(-1)?.event
    if (!poke) return
    shaking.value = poke.to ?? ''
    if (poke.to === 'me') navigator.vibrate?.(40)
    clearTimeout(timer)
    timer = setTimeout(() => { shaking.value = '' }, SHAKE)
  })
  onUnmounted(() => clearTimeout(timer))
  return shaking
}

function useMention(contact: Ref<ChatContact | undefined>, draft: Ref<string>) {
  const { t } = useI18n()
  const typed = computed(() => (contact.value?.members ? mentionAt(draft.value) : undefined))
  const hits = computed(() => (typed.value === undefined ? [] : mentionHits(contact.value!.members!, typed.value)))
  const everyone = computed(() => typed.value !== undefined && t('chat.group.all').startsWith(typed.value))
  const mention = (name: string): void => { draft.value = `${draft.value.replace(/@[^\s@]{0,20}$/, '')}@${name} ` }
  return { hits, everyone, mention }
}

export function usePeople({ id, contact, messages, act, send }: Room, draft: Ref<string>) {
  const { t } = useI18n()
  const eventText = useEventText()
  const group = computed(() => !!contact.value?.members)
  const speaker = (who?: string): Member | undefined => (group.value ? whoIs(contact.value, who) : undefined)
  const label = (who?: string): string => {
    const name = speaker(who)
    return name ? t('chat.group.open', { name: callMember(name) }) : t('chat.openInfo', { name: contact.value?.name ?? '' })
  }
  /** 同一個人接著說時，名字只寫在第一句上面。 */
  const nameOver = (who?: string, before?: { who?: string; from?: string; event?: unknown }): string | undefined => {
    const person = speaker(who)
    return person && (!before || before.from === 'me' || before.event || before.who !== who) ? callMember(person) : undefined
  }
  const dress = (rows: Row[]) => rows.map(({ message: m, stamp }, i) => ({
    m, stamp, face: speaker(m.who) ?? contact.value, label: label(m.who), event: m.event && eventText(contact.value, m.event),
    name: m.from === 'them' ? nameOver(m.who, stamp ? undefined : rows[i - 1]?.message) : undefined, speaker: speaker(m.who) && callMember(speaker(m.who)),
  }))
  /** 點了哪一位的頭像。離開的人也看得到資料。 */
  const picked = shallowRef('')
  const member = computed(() => speaker(picked.value))
  const gone = computed(() => !contact.value?.members?.some((m) => m.id === picked.value))
  const open = computed({ get: () => !!member.value, set: (v) => { if (!v) picked.value = '' } })
  const poke = (who?: string): void => { const to = who ?? contact.value?.characterId; if (to) void send({ text: '', event: { kind: 'poke', by: 'me', to } }) }
  const change = (who: string, patch: Pick<Member, 'nick' | 'muted'>): void => { void act((r) => r.setMember(id.value, who, patch)) }
  const remove = (who: string): void => { void act((r) => r.seat(id.value, (contact.value?.members ?? []).map((m) => m.id).filter((x) => x !== who))) }
  return { group, speaker, nameOver, dress, picked, member, gone, open, poke, change, remove, shaking: useShake(messages), ...useMention(contact, draft) }
}
