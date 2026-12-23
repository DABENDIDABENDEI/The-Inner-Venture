// 角色卡頁的世界書：綁定只記在書上，這裡直接改書，和角色卡的「保存」分開。
import { onMounted, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { featureRoute, isUsable, loadRepo } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'

export interface BookLink { id: string; name: string; on: boolean; count: number; state: 'linked' | 'global' | 'chats' | 'free' }
export interface BooksRepo {
  linksOf(characterId: string): Promise<BookLink[]>
  setLinked(bookId: string, characterId: string, on: boolean): Promise<void>
  createFor(characterId: string, name: string, book?: unknown): Promise<string>
  exportFor(characterId: string): Promise<unknown>
}
export const booksRepo = (): Promise<BooksRepo> => loadRepo<BooksRepo>('worldbook')

export function useCardBooks(id: string) {
  const { t } = useI18n()
  const router = useRouter()
  const books = shallowRef<BookLink[]>([])
  async function act(run: (r: BooksRepo) => Promise<unknown>): Promise<void> {
    try {
      const r = await booksRepo()
      await run(r)
      books.value = await r.linksOf(id)
    } catch { showToast(t('common.error'), 'error') }
  }
  const link = (book: BookLink, on: boolean): Promise<void> => act((r) => r.setLinked(book.id, id, on))
  const write = (name: string): Promise<void> => act(async (r) => {
    const bookId = await r.createFor(id, t('character.books.newName', { name }))
    await router.push(featureRoute('worldbook', 'book', { id: bookId }))
  })
  onMounted(() => { if (isUsable('worldbook')) void act(async () => {}) })
  return { books, link, write }
}
