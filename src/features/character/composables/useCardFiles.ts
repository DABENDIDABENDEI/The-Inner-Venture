// 匯入和匯出角色卡檔案。內嵌的世界書會變成一本綁定這位角色的書，匯出時再放回去。
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { prepareImage } from '@/core/assets'
import { featureRoute, isUsable, loadRepo } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { platform } from '@/core/platform'
import { showToast } from '@/ui'
import type { CharacterRepo } from '../data/repo'
import { fileName, readCardFile, writeCardFile } from '../logic/cardFile'
import type { CardInput } from '../types'
import { booksRepo } from './useCardBooks'

async function importCard(file: File): Promise<{ id: string; name: string; entries: number }> {
  const { card, book, image } = await readCardFile(file)
  // 圖片讀不出來時還是把文字帶進來。
  const avatar = image ? await prepareImage(file).catch(() => undefined) : undefined
  try {
    const { id, name } = await (await loadRepo<CharacterRepo>('character')).save({ ...card, avatarId: avatar?.id })
    if (!book || !isUsable('worldbook')) return { id, name, entries: 0 }
    await (await booksRepo()).createFor(id, name, book)
    return { id, name, entries: Object.keys(book.entries).length }
  } finally { avatar?.release() }
}

export function useCardFiles() {
  const { t } = useI18n()
  const router = useRouter()
  const busy = ref(false)
  async function load(file: File | undefined): Promise<void> {
    if (!file || busy.value) return
    busy.value = true
    try {
      const { id, name, entries } = await importCard(file)
      showToast(entries ? t('character.file.importedBook', { name, n: entries }) : t('character.file.imported', { name }))
      await router.push(featureRoute('character', 'edit', { id }))
    } catch (err) {
      console.warn('[character] import failed', err)
      showToast(t('character.file.invalid'), 'error', 4000)
    } finally { busy.value = false }
  }
  async function save(card: CardInput, kind: 'png' | 'json'): Promise<void> {
    busy.value = true
    try {
      const book = card.id && isUsable('worldbook') ? await (await booksRepo()).exportFor(card.id) : undefined
      platform.saveFile(fileName(card.name, kind), await writeCardFile(card, book, kind))
    } catch (err) {
      console.warn('[character] export failed', err)
      showToast(t('common.error'), 'error')
    } finally { busy.value = false }
  }
  return { busy, load, save }
}
