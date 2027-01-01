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

/** 檔案看得懂，是下載程式或存檔時出了問題。 */
class SaveError extends Error {}

/** entries：帶進來的世界書條目數；-1 是角色存好了，但世界書存不進去。 */
async function importCard(file: File): Promise<{ id: string; name: string; entries: number }> {
  const { card, book, image } = await readCardFile(file)
  // 先把要用的都載好才開始存，免得存到一半才發現載不到。
  const withBook = !!book && isUsable('worldbook')
  const [cards, books] = await Promise.all([loadRepo<CharacterRepo>('character'), withBook ? booksRepo() : undefined])
    .catch((err: unknown) => { throw new SaveError(String(err)) })
  // 圖片讀不出來時還是把文字帶進來。
  const avatar = image ? await prepareImage(file).catch(() => undefined) : undefined
  try {
    const { id, name } = await cards.save({ ...card, avatarId: avatar?.id }).catch((err: unknown) => { throw new SaveError(String(err)) })
    if (!book || !books) return { id, name, entries: 0 }
    try {
      await books.createFor(id, name, book)
      return { id, name, entries: Object.keys(book.entries).length }
    } catch (err) {
      console.warn('[character] book import failed', err)
      return { id, name, entries: -1 }
    }
  } finally { avatar?.release() }
}

export function useCardFiles() {
  const { t } = useI18n()
  const router = useRouter()
  const busy = ref(false)
  /** 一次匯入好幾張時，做到第幾張。 */
  const progress = ref<{ i: number; n: number }>()
  /** 一張就直接打開；好幾張就留在列表，最後說成功幾張。 */
  async function load(files: File[]): Promise<void> {
    if (!files.length || busy.value) return
    busy.value = true
    try { await (files.length > 1 ? loadMany(files) : loadOne(files[0])) } finally { busy.value = false }
  }
  async function loadMany(files: File[]): Promise<void> {
    let bad = 0
    for (const [i, file] of files.entries()) {
      progress.value = { i: i + 1, n: files.length }
      try { await importCard(file) } catch (err) {
        console.warn('[character] import failed', err)
        bad++
      }
    }
    progress.value = undefined
    const n = files.length - bad
    showToast(bad ? t('character.file.importedSome', { n, bad }) : t('character.file.importedMany', { n }), bad ? 'error' : undefined, 4000)
  }
  async function loadOne(file: File): Promise<void> {
    try {
      const { id, name, entries } = await importCard(file)
      if (entries < 0) showToast(t('character.file.noBook', { name }), 'error', 5000)
      else showToast(entries ? t('character.file.importedBook', { name, n: entries }) : t('character.file.imported', { name }))
      await router.push(featureRoute('character', 'edit', { id }))
    } catch (err) {
      console.warn('[character] import failed', err)
      showToast(t(err instanceof SaveError ? 'character.file.failed' : 'character.file.invalid'), 'error', 4000)
    }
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
  return { busy, progress, load, save }
}
