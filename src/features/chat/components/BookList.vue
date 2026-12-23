<script setup lang="ts">
// 這段對話會用到的世界書：全部對話的、綁定他的、指定這段對話的。
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { ListRow } from '@/ui'
import type { Book } from '../composables/useChatSettings'

defineProps<{ books: Book[] }>()
const { t } = useI18n()
const note = (b: Book): string => [
  t(`chat.settings.scope.${b.binding.kind}`),
  b.on ? t('chat.settings.entries', { n: b.entries.filter((e) => e.on).length }) : t('chat.settings.bookOff'),
].join(' · ')
</script>

<template>
  <div class="books">
    <p v-if="!books.length" class="hint">{{ t('chat.settings.noBooks') }}</p>
    <RouterLink v-for="b in books" :key="b.id" :to="featureRoute('worldbook', 'book', { id: b.id })">
      <ListRow :title="b.name" :subtitle="note(b)" :state="b.on ? 'normal' : 'muted'" />
    </RouterLink>
  </div>
</template>

<style scoped>
@layer features {
  .books { display: flex; flex-direction: column; gap: 8px; }
  a { color: inherit; text-decoration: none; }
  .hint { font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
}
</style>
