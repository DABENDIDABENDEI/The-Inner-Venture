// 寫卡：讀出舊卡或開新卡、儲存、刪除。標籤用逗號或頓號分開。
// 頭像圖片只是表單草稿，按儲存且成功後才寫進角色卡。
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { isUsable, loadRepo } from '@/core/feature'
import { listChats } from '@/core/identity'
import { useBack, useDraft, useLeaveGuard } from '@/ui'
import type { CharacterRepo } from '../data/repo'
import { emptyCard, splitTags } from '../logic/card'
import type { Draft } from '../logic/draft'
import type { CardInput } from '../types'

export type SaveResult = 'ok' | 'needName' | 'failed'
export type CardForm = Omit<CardInput, 'id' | 'tags'> & { tags: string }

const repo = (): Promise<CharacterRepo> => loadRepo<CharacterRepo>('character')

interface SmsSource { getThread(id: string): Promise<{ thread: { last: string } } | undefined>; removeWith(id: string): Promise<void> }
/** 和他有幾段對話、有沒有短信，刪除時問要不要一起刪。 */
async function talksWith(characterId: string): Promise<{ chats: number; sms: boolean }> {
  const chats = (await listChats()).filter((x) => x.characterId === characterId).length
  return { chats, sms: isUsable('sms') && !!(await (await loadRepo<SmsSource>('sms')).getThread(characterId))?.thread.last }
}
/** 連同和他的對話、短信一起刪，回傳刪了哪幾段。 */
async function removeTalks(characterId: string): Promise<string[]> {
  if (isUsable('sms')) await (await loadRepo<SmsSource>('sms')).removeWith(characterId)
  if (!isUsable('chat')) return []
  const ids = (await listChats()).filter((x) => x.characterId === characterId).map((x) => x.id)
  await (await loadRepo<{ removeWith(id: string): Promise<void> }>('chat')).removeWith(characterId)
  return ids
}

export function useCardEditor() {
  const { query } = useRoute()
  const back = useBack(() => '/app/character/home')
  const id = typeof query.id === 'string' ? query.id : undefined
  const form = reactive<CardForm>({ ...emptyCard(), seed: Math.floor(Math.random() * 6), avatarId: undefined, tags: '' })
  const { dirty, mark } = useDraft(() => form)
  const { asking, discard, leave } = useLeaveGuard(() => dirty.value)
  const loaded = ref(!id)
  const saving = ref(false)
  const loadError = ref(false)
  const talks = ref({ chats: 0, sms: false })
  const card = computed<CardInput>(() => ({
    ...form, id, name: form.name.trim(), avatarId: form.avatarId || undefined, tags: splitTags(form.tags), greetings: form.greetings.filter((g) => g.trim()),
  }))

  onMounted(async () => {
    if (!id) return
    try {
      const c = await (await repo()).get(id)
      if (!c) throw new Error('Missing card')
      Object.assign(form, { ...c, tags: c.tags.join('、') })
      mark()
      loaded.value = true
      talks.value = await talksWith(id)
    } catch { loadError.value = !loaded.value }
  })
  /** 存好以後退回上一頁；在提醒裡選「保存」時去本來要去的地方。 */
  async function save(next: () => unknown = back): Promise<SaveResult> {
    if (!card.value.name) return 'needName'
    if (saving.value) return 'ok'
    saving.value = true
    try { await (await repo()).save(card.value) } catch { return 'failed' } finally { saving.value = false }
    mark()
    await next()
    return 'ok'
  }
  async function remove(withTalks: boolean): Promise<void> {
    if (!id) return
    const chatIds = withTalks ? await removeTalks(id) : []
    await (await repo()).remove(id)
    mark()
    await back(id, ...chatIds)
  }
  const fill = ({ tags, ...rest }: Draft): void => { Object.assign(form, rest, tags ? { tags: tags.join('、') } : {}) }
  return { id, isNew: !id, form, card, loaded, saving, save, remove, talks, fill, loadError, asking, discard, leave }
}
