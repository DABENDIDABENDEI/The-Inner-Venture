<script setup lang="ts">
// 這段對話會用到的世界書：全部對話的、綁定他的、指定這段對話的。列的樣式和設定頁其他列共用（.row、.hint 寫在 SettingsScreen）。
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import type { Book } from '../composables/useChatSettings'

defineProps<{ books: Book[] }>()
const { t } = useI18n()
const note = (b: Book): string => [
  t(`chat.settings.scope.${b.binding.kind}`),
  b.on ? t('chat.settings.entries', { n: b.entries.filter((e) => e.on).length }) : t('chat.settings.bookOff'),
].join(' · ')
</script>

<template>
  <p v-if="!books.length" class="hint">{{ t('chat.settings.noBooks') }}</p>
  <RouterLink v-for="b in books" :key="b.id" :to="featureRoute('worldbook', 'book', { id: b.id })" class="row" data-part="list-row" :data-state="b.on ? 'normal' : 'muted'">
    <span>{{ b.name }}<small>{{ note(b) }}</small></span><Icon name="back" :size="18" class="go" />
  </RouterLink>
</template>

<style scoped>
@layer features {
  a { color: inherit; text-decoration: none; }
  a[data-state='muted'] { opacity: 0.7; }
  .go { flex: none; transform: rotate(180deg); opacity: 0.7; }
}
</style>
