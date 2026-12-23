<script setup lang="ts">
// 世界書：哪些書綁定了他。全部對話、指定對話的書只列出來，範圍要到書裡改。
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { GlassButton, ToggleSwitch } from '@/ui'
import { useCardBooks, type BookLink } from '../composables/useCardBooks'

const props = defineProps<{ id?: string; name: string }>()
const { t } = useI18n()
const { books, link, write } = useCardBooks(props.id ?? '')
const editable = (b: BookLink): boolean => b.state === 'linked' || b.state === 'free'
</script>

<template>
  <p v-if="!isUsable('worldbook')" class="hint">{{ t('character.books.off') }}</p>
  <p v-else-if="!id" class="hint">{{ t('character.books.saveFirst') }}</p>
  <template v-else>
    <p class="hint">{{ t('character.books.hint') }}</p>
    <div v-for="b in books" :key="b.id" class="row" :data-book="b.id">
      <RouterLink :to="featureRoute('worldbook', 'book', { id: b.id })">{{ b.name }}<small>{{ t('character.books.count', { n: b.count }) }}<template v-if="!b.on"> · {{ t('character.books.closed') }}</template></small></RouterLink>
      <ToggleSwitch v-if="editable(b)" :model-value="b.state === 'linked'" :label="t('character.books.link', { name: b.name })" @update:model-value="link(b, $event)" />
      <span v-else class="state">{{ t(`character.books.${b.state}`) }}</span>
    </div>
    <GlassButton variant="ghost" @click="write(name)">{{ t('character.books.write') }}</GlassButton>
  </template>
</template>

<style scoped>
@layer features {
  .hint { font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .row { min-height: 48px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .row a { flex: 1; min-width: 0; color: inherit; font-size: 14.5px; text-decoration: none; }
  .row a:hover { text-decoration: underline; }
  small { display: block; margin-top: 3px; font-size: 12px; color: var(--text-soft); }
  .state { flex: none; font-size: 12px; color: var(--text-soft); }
}
</style>
