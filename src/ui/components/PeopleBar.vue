<script setup lang="ts">
// 找人的那一條：搜尋框和標籤。按鈕（排序、換排法）放在 slot，會排在搜尋框右邊。
import { toRefs } from 'vue'
import { PINNED, UNTAGGED } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import type { PeopleFind, TagChip } from '../composables/usePeople'
import Icon from './Icon.vue'

const props = defineProps<{ find: PeopleFind }>()
const { query, tag } = toRefs(props.find)
const { t } = useI18n()
const label = (c: TagChip): string => c.tag ?? t(`common.find.${c.id === PINNED ? 'pinned' : c.id === UNTAGGED ? 'untagged' : 'all'}`)
</script>

<template>
  <div class="find" data-part="people-bar">
    <div class="line">
      <label class="box">
        <Icon name="search" :size="18" />
        <input v-model="query" type="search" :placeholder="t('common.find.hint')" :aria-label="t('common.find.hint')">
        <button v-if="query" type="button" class="clear" :aria-label="t('common.find.clear')" @click="query = ''"><Icon name="close" :size="16" /></button>
      </label>
      <slot />
    </div>
    <div v-if="find.chips.length" class="chips" role="group" :aria-label="t('common.find.tags')">
      <button v-for="c in find.chips" :key="c.id" type="button" class="chip" :aria-pressed="find.on === c.id" :data-tag="c.id" @click="tag = c.id">
        <Icon v-if="c.id === PINNED" name="star" :size="14" />{{ label(c) }}<span class="n">{{ c.n }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .find { display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px; }
  .line { display: flex; align-items: center; gap: 8px; }
  .box { flex: 1; min-width: 0; height: 42px; display: flex; align-items: center; gap: 8px; padding: 0 6px 0 14px; border: 1px solid var(--row-border); border-radius: 21px; background: var(--row-bg); color: var(--text-soft); }
  .box:focus-within { border-color: currentColor; }
  input { flex: 1; min-width: 0; height: 100%; border: 0; background: none; color: var(--text); font: inherit; font-size: 15px; outline: none; }
  .find .line .box input:focus-visible { outline: none; }
  input::placeholder { color: var(--text-soft); opacity: 1; }
  input::-webkit-search-cancel-button { display: none; }
  .clear { flex: none; width: 34px; height: 34px; display: grid; place-items: center; }
  .chips { display: flex; gap: 8px; margin-inline: calc(-1 * var(--bleed, 0px)) calc(-1 * var(--bleed-end, 0px)); padding-inline: var(--bleed, 0px) var(--bleed-end, 0px); overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain; }
  .chips::-webkit-scrollbar { display: none; }
  .chip { flex: none; height: 34px; display: inline-flex; align-items: center; gap: 5px; padding: 0 13px; border: 1px solid var(--ghost-border); border-radius: 17px; background: var(--ghost-bg); font-size: 13px; }
  .chip:hover { border-color: currentColor; }
  .chip[aria-pressed='true'] { background: var(--pill-bg); color: var(--pill-text); text-shadow: none; }
  .n { font-size: 11px; opacity: 0.75; font-variant-numeric: tabular-nums; }
}
</style>
