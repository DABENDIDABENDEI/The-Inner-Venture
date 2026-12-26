<script setup lang="ts">
// 會用到的世界書立在架子上：全部對話的、綁定他的、指定這段對話的。關掉的那本只剩虛線框。書脊下面的數字是啟用幾條。
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import type { Book } from '../composables/useChatSettings'

defineProps<{ books: Book[] }>()
const { t } = useI18n()
const active = (b: Book): number => b.entries.filter((e) => e.on).length
const note = (b: Book): string => [
  b.name, t(`chat.settings.scope.${b.binding.kind}`), b.on ? t('chat.settings.entries', { n: active(b) }) : t('chat.settings.bookOff'),
].join(' · ')
</script>

<template>
  <div class="shelf" data-set="books">
    <RouterLink v-for="b in books" :key="b.id" class="book" :to="featureRoute('worldbook', 'book', { id: b.id })" :data-state="b.on ? 'on' : 'off'" :aria-label="note(b)" :title="note(b)">
      <span class="name">{{ b.name }}</span><span class="n">{{ b.on ? active(b) : '–' }}</span>
    </RouterLink>
    <p v-if="!books.length">{{ t('chat.settings.noBooks') }}</p>
    <RouterLink class="go" :to="featureRoute('worldbook', 'home')"><Icon name="forward" :size="16" />{{ t('chat.settings.addBook') }}</RouterLink>
  </div>
</template>

<style scoped>
@layer features {
  .shelf { display: flex; align-items: flex-end; gap: 5px; overflow-x: auto; scrollbar-width: none; padding: 4px 10px 0; border-bottom: 5px solid var(--ghost-border); border-radius: 0 0 4px 4px; }
  .book {
    --paper: var(--paper-lilac-rgb); flex: none; width: 44px; height: 130px; padding: 12px 0 8px; display: flex; flex-direction: column; align-items: center; justify-content: space-between; gap: 6px;
    border-radius: 6px 6px 2px 2px; background: linear-gradient(90deg, rgb(var(--paper-ink-rgb) / 0.12) 0 4px, transparent 4px), rgb(var(--paper) / 0.92); color: rgb(var(--paper-ink-rgb)); text-decoration: none; text-shadow: none;
  }
  .book:nth-child(4n + 2) { --paper: var(--paper-mint-rgb); height: 120px; }
  .book:nth-child(4n + 3) { --paper: var(--paper-rose-rgb); height: 126px; }
  .book:nth-child(4n) { --paper: var(--paper-lemon-rgb); height: 118px; }
  .book[data-state='off'] { border: 1.5px dashed var(--ghost-border); border-bottom: 0; background: var(--ghost-bg); color: inherit; }
  /* 一字一行往下排。不用 writing-mode：有些手機的中文字型沒有直排資訊，字會疊在一起。 */
  .name { width: 1em; display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 5; word-break: break-all; text-align: center; font-size: 13px; line-height: 1.25; }
  .n { flex: none; font-size: 11.5px; line-height: 1; }
  p { flex: 1; min-width: 0; padding: 12px 0; font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .go { flex: none; min-width: 64px; min-height: 64px; margin-inline-start: auto; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; color: inherit; font-size: 12px; text-decoration: none; }
  @media (hover: hover) { .book:hover { transform: translateY(2px); } .go:hover { text-decoration: underline; } }
}
</style>
