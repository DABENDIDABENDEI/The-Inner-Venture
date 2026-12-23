<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { featureRoute, loadRepo, useRepoQuery } from '@/core/feature'
import { listCharacters, listChats } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, GlassButton, ModalDialog, showToast } from '@/ui'
import type { WorldbookRepo } from '../data/repo'
import type { BookDetails } from '../types'
import { newBook } from '../books'
import BookForm from '../components/BookForm.vue'

const { t } = useI18n()
const router = useRouter()
const route = useRoute()
const id = typeof route.query.id === 'string' ? route.query.id : undefined
const back = id ? '/app/worldbook/book?id=' + encodeURIComponent(id) : '/app/worldbook/home'
const confirming = ref(false)
const saving = ref(false)
const busy = ref(false)
/** 已經存好或刪掉，可以直接離開，不用再問有沒有保存。 */
const done = ref(false)
async function finish() {
  done.value = true
  await nextTick()
}
const { data, loading, error, reload } = useRepoQuery('worldbook', async (repo: WorldbookRepo) => {
  const [book, cards, chats] = await Promise.all([id ? repo.get(id) : newBook(), listCharacters(), listChats()])
  if (!book) throw new Error('Missing book')
  return { book, cards, chats }
})

async function commit(book?: BookDetails) {
  if (saving.value || busy.value) return
  saving.value = true
  try {
    const repo = await loadRepo<WorldbookRepo>('worldbook')
    if (book) {
      const saved = await repo.saveBook(book, id)
      await finish()
      if (id && window.history.state?.back === back) router.back()
      else await router.replace(featureRoute('worldbook', 'book', { id: saved.id }))
    } else if (id) {
      await repo.removeBook(id)
      await finish()
      await router.replace(featureRoute('worldbook'))
    }
  } catch { showToast(t('common.error'), 'error') }
  finally { saving.value = false }
}
</script>

<template>
  <AppScreen screen="worldbook-edit" feature="worldbook" :title="t(id ? 'worldbook.manage' : 'worldbook.newBook')" :back-to="back">
    <template #end>
      <GlassButton form="book-form" type="submit" size="sm" :disabled="!data || busy || saving">{{ t('common.save') }}</GlassButton>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <BookForm v-if="data" v-model:busy="busy" v-bind="data" :done="done" @save="commit">
        <GlassButton v-if="id" variant="ghost" :disabled="busy || saving" @click="confirming = true">{{ t('worldbook.removeBook') }}</GlassButton>
      </BookForm>
    </AsyncBlock>
    <ModalDialog v-model:open="confirming" danger :title="t('worldbook.removeBook')" :message="t('worldbook.removeHint', { name: data?.book.name })" @confirm="commit()" />
  </AppScreen>
</template>
