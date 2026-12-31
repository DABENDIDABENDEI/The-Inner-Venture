// 送出抽屜填到一半的東西：金額、給誰、寫什麼。三種共用，切換時不會不見。
import { computed, reactive, ref, watch, type Ref } from 'vue'
import type { ChatLinkContext, ShareCard, TalkPerson } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { giftArtOf, giftPrice, type GiftArt } from '@/core/gifts'
import { showToast } from '@/ui'
import { readCents, yuan } from '../logic/deals'
import { send, type Out } from '../logic/flow'
import { keepWrap, lastWrap } from '../logic/wraps'
import { ALL, type DealKind, type Wrap } from '../types'

/** 單筆最多（分）。 */
export const MOST = 9_999_999
export interface Draft { amount: string; note: string; to: string; parts: number; split: 'luck' | 'even'; item?: { name: string; art: GiftArt; own?: boolean }; way: 'give' | 'ask'; wrap: Wrap }
const blank = (): Draft => ({ amount: '', note: '', to: '', parts: 0, split: 'luck', way: 'give', wrap: lastWrap() })

export function useSend(props: { context: ChatLinkContext; people: TalkPerson[]; group: boolean }, cents: Ref<number>) {
  const { t } = useI18n()
  const kind = ref<DealKind>('red')
  const draft = reactive<Draft>(blank())
  const busy = ref(false)
  /** 群裡的紅包預設發給所有人；轉帳和禮物要選一位。 */
  const to = computed(() => {
    if (!props.group) return props.people[0]?.id ?? props.context.characterId ?? ''
    if (kind.value === 'red') return draft.to || ALL
    return draft.to && draft.to !== ALL ? draft.to : props.people[0]?.id ?? ''
  })
  const all = computed(() => props.group && kind.value === 'red' && to.value === ALL)
  const parts = computed(() => Math.min(Math.max(1, draft.parts || props.people.length), props.people.length))
  const money = computed(() => readCents(draft.amount))
  const asking = computed(() => kind.value === 'gift' && draft.way === 'ask')
  const problem = computed(() => {
    if (!money.value) return Number(draft.amount) > MOST / 100 ? t('wallet.send.tooMuch', { n: yuan(MOST) }) : 'empty'
    if (all.value && money.value < parts.value) return 'empty'
    if (kind.value === 'gift' && !draft.item?.name.trim()) return 'empty'
    return ''
  })
  const short = computed(() => !problem.value && !asking.value && money.value! > cents.value)
  // 自己取名字的，圖跟著名稱變。
  watch(() => draft.item?.name, (name) => { if (draft.item?.own && name !== undefined) draft.item.art = giftArtOf(name) })
  function pick(art: GiftArt, name: string, own = false): void {
    draft.item = { name, art, ...(own ? { own } : {}) }
    draft.amount = own ? '' : String(giftPrice(art))
  }
  function back(): void { draft.item = undefined; draft.amount = '' }
  function reset(): void { Object.assign(draft, blank()); draft.item = undefined }
  // 紅包和禮物的金額不是同一回事，換種類就清掉。
  watch(kind, (now, before) => { if (now === 'gift' || before === 'gift') { draft.amount = ''; draft.item = undefined } })

  async function submit(): Promise<ShareCard | undefined> {
    if (busy.value || problem.value || short.value) return
    busy.value = true
    const out: Out = {
      kind: kind.value, to: to.value, cents: money.value!, note: draft.note.trim(),
      ...(asking.value ? {} : { wrap: draft.wrap }),
      ...(kind.value === 'gift' ? { item: { name: draft.item!.name.trim(), art: draft.item!.art } } : {}), ...(asking.value ? { ask: true } : {}),
      ...(all.value ? { parts: parts.value, even: draft.split === 'even' } : {}),
    }
    keepWrap(draft.wrap)
    try {
      const card = await send(props.context, out, props.people.map((p) => p.id), props.group && out.to !== ALL ? props.people.find((p) => p.id === out.to)?.name : undefined)
      reset()
      return card
    } catch (err) {
      console.warn('[wallet] send failed', err)
      showToast(t('common.error'), 'error')
    } finally { busy.value = false }
  }
  return { kind, draft, busy, to, all, parts, money, asking, problem, short, pick, back, reset, submit }
}
export type Sender = ReturnType<typeof useSend>
