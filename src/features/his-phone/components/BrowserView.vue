<script setup lang="ts">
// 他的瀏覽器：上面是網址列，停在最後搜的那句；下面是照日子排的瀏覽記錄。點一筆可以拿去問他。
import { computed, ref } from 'vue'
import { formatTime, useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import { usePeek } from '../composables/usePeek'
import { useDay } from '../composables/useWhen'
import { byDay } from '../logic/when'
import type { Visit } from '../types'
import AppPage from './AppPage.vue'
import AskButton from './AskButton.vue'

const props = defineProps<{ data: Visit[] }>()
const { t } = useI18n()
const day = useDay()
const { saw } = usePeek()
const days = computed(() => byDay(props.data))
const last = computed(() => props.data.find((v) => v.kind === 'search')?.text ?? props.data[0]?.text ?? '')
const picked = ref<Visit>()
function pick(v: Visit): void {
  picked.value = picked.value?.id === v.id ? undefined : v
  if (picked.value) saw(t('his-phone.seen.visit', { text: v.text }))
}
</script>

<template>
  <AppPage :title="t('his-phone.apps.browser')">
    <div v-if="last" class="address"><Icon name="search" :size="17" /><span>{{ last }}</span></div>
    <section v-for="d in days" :key="d.day" class="day">
      <h2>{{ day(d.day) }}</h2>
      <div class="list">
        <template v-for="v in d.rows" :key="v.id">
          <button type="button" class="row" data-part="list-row" :data-kind="v.kind" :aria-expanded="picked?.id === v.id" @click="pick(v)">
            <span class="ic"><Icon :name="v.kind === 'search' ? 'search' : 'globe'" :size="16" /></span><span class="text">{{ v.text }}</span><time>{{ formatTime(new Date(v.at)) }}</time>
          </button>
          <div v-if="picked?.id === v.id" class="more"><AskButton :title="v.text" :note="t(`his-phone.browser.${v.kind}`)" :text="t('his-phone.ask.visit', { text: v.text })" /></div>
        </template>
      </div>
    </section>
    <p v-if="!data.length" class="none">{{ t('common.empty') }}</p>
  </AppPage>
</template>

<style scoped>
@layer features {
  .address { height: 46px; padding: 0 16px; display: flex; align-items: center; gap: 9px; border-radius: 23px; font-size: 15px; background: var(--his-card); box-shadow: 0 2px 10px -4px rgb(var(--his-shade-rgb) / 0.2); }
  .address svg { flex: none; opacity: 0.55; }
  .address span { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .day { margin-top: 20px; }
  h2 { padding: 0 4px 7px; font-size: 13.5px; font-weight: 500; color: rgb(var(--his-text-rgb) / 0.58); }
  .list { border-radius: 16px; overflow: hidden; background: var(--his-card); }
  .row { width: 100%; min-height: 54px; padding: 9px 14px; display: flex; align-items: center; gap: 12px; text-align: start; color: inherit; }
  .row:active { background: rgb(var(--his-text-rgb) / 0.06); }
  .row:not(:first-child) { box-shadow: 0 -1px 0 rgb(var(--his-text-rgb) / 0.08); }
  .ic { width: 32px; height: 32px; flex: none; display: grid; place-items: center; border-radius: 9px; color: var(--his-accent); background: color-mix(in srgb, var(--his-accent) 14%, transparent); }
  .text { flex: 1; min-width: 0; font-size: 15px; line-height: 1.45; overflow-wrap: anywhere; }
  time { flex: none; font-size: 12.5px; color: rgb(var(--his-text-rgb) / 0.5); }
  .more { padding: 0 14px 12px 58px; display: flex; }
  .none { padding: 60px 0; text-align: center; font-size: 15px; color: rgb(var(--his-text-rgb) / 0.55); }
}
</style>
