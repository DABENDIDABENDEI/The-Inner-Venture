<script setup lang="ts">
// 展開後的世界書清單，這段對話會用到的：全部對話的、綁定他的、指定這段對話的。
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
  <div class="sub">
    <p v-if="!books.length">{{ t('chat.settings.noBooks') }}</p>
    <RouterLink v-for="b in books" :key="b.id" :to="featureRoute('worldbook', 'book', { id: b.id })" :data-state="b.on ? 'on' : 'off'">
      <span class="text"><span>{{ b.name }}</span><small>{{ note(b) }}</small></span>
      <Icon name="forward" :size="14" />
    </RouterLink>
  </div>
</template>

<style scoped>
@layer features {
  .sub { padding: 0 12px 8px 58px; }
  a { min-height: 48px; display: flex; align-items: center; gap: 12px; color: inherit; text-decoration: none; }
  a[data-state='off'] { opacity: 0.7; }
  .text { flex: 1; min-width: 0; font-size: 13.5px; line-height: 1.4; }
  .text > * { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  small { font-size: 11.5px; color: var(--text-soft); }
  p { padding-bottom: 6px; font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  @media (hover: hover) { a:hover { text-decoration: underline; } }
}
</style>
