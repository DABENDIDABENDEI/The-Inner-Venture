<script setup lang="ts">
// 他怎麼看你們：一張用膠帶貼著的卡。大字是他覺得的關係，下面是他的心裡話，最底下是一路走過來的說法。
import { computed } from 'vue'
import { formatDateTime, useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import type { Bond } from '../types'

const props = defineProps<{ bond?: Bond; busy: boolean }>()
defineEmits<{ edit: [] }>()
const { t } = useI18n()
const written = computed(() => !!(props.bond?.name || props.bond?.feeling))
const trail = computed(() => (props.bond?.past ?? []).slice(-3).map((p) => p.name))
</script>

<template>
  <button type="button" class="card" data-set="bond" :data-state="written ? 'on' : 'off'" :aria-busy="busy" @click="$emit('edit')">
    <template v-if="written && bond">
      <span class="label"><Icon name="heart" :size="15" />{{ t('chat.bond.label') }}</span>
      <strong>{{ bond.name || t('chat.bond.nameless') }}</strong>
      <span v-if="bond.feeling" class="feeling">{{ bond.feeling }}</span>
      <span class="foot">
        <span v-if="trail.length" class="trail">{{ t('chat.bond.before') }}<i v-for="(p, i) in trail" :key="i">{{ p }}</i></span>
        <time>{{ busy ? t('chat.bond.working') : formatDateTime(new Date(bond.at)) }}</time>
      </span>
    </template>
    <span v-else class="empty"><Icon name="heart" :size="20" />{{ busy ? t('chat.bond.working') : t('chat.bond.empty') }}</span>
  </button>
</template>

<style scoped>
@layer features {
  .card {
    position: relative; width: 100%; margin-top: 14px; padding: 20px 18px 13px; display: flex; flex-direction: column; gap: 6px; border-radius: 6px 18px 18px 18px; text-align: start; text-shadow: none;
    background: rgb(var(--paper-rose-rgb) / 0.94); color: rgb(var(--paper-ink-rgb)); box-shadow: 0 4px 12px rgb(var(--shadow-rgb) / 0.18);
  }
  /* 上面那截紙膠帶。 */
  .card::before { content: ''; position: absolute; top: -8px; left: 26px; width: 76px; height: 18px; background: rgb(var(--paper-lemon-rgb) / 0.92); transform: rotate(-3deg); box-shadow: 0 1px 3px rgb(var(--shadow-rgb) / 0.14); }
  .label { display: flex; align-items: center; gap: 5px; font-size: 12.5px; }
  strong { font-size: 21px; font-weight: 500; line-height: 1.35; letter-spacing: 1px; overflow-wrap: anywhere; }
  .feeling { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 4; font-size: 14px; line-height: 1.7; white-space: pre-line; overflow-wrap: anywhere; }
  .foot { margin-top: 4px; padding-top: 9px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 12px; border-top: 1px dashed rgb(var(--paper-ink-rgb) / 0.3); font-size: 12px; }
  .trail { display: flex; flex-wrap: wrap; gap: 4px 6px; }
  .trail { align-items: center; }
  .trail i { padding: 1px 8px; border: 1px solid rgb(var(--paper-ink-rgb) / 0.35); border-radius: var(--radius-pill); font-style: normal; }
  time { margin-inline-start: auto; }
  .card[data-state='off'] { margin-top: 0; padding: 14px 18px; border: 1.5px dashed var(--ghost-border); border-radius: 18px; background: var(--ghost-bg); color: inherit; box-shadow: none; }
  .card[data-state='off']::before { content: none; }
  .empty { display: flex; align-items: center; gap: 12px; min-height: 44px; font-size: 13px; line-height: 1.6; }
  @media (hover: hover) { .card:hover { transform: translateY(-1px); } }
}
</style>
