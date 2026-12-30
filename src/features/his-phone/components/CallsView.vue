<script setup lang="ts">
// 他的通話記錄：和你的那幾通是真的，其他人的是他寫的。點一筆看語音留言、帶去問他。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { clockOf, Icon } from '@/ui'
import { usePeek } from '../composables/usePeek'
import { useWhen } from '../composables/useWhen'
import { kindOf } from '../logic/describe'
import type { PhoneCall } from '../types'
import AppPage from './AppPage.vue'
import AskButton from './AskButton.vue'

defineProps<{ data: PhoneCall[] }>()
const { t } = useI18n()
const when = useWhen()
const { saw } = usePeek()
const opened = ref('')
const kind = (c: PhoneCall): string => t(`his-phone.calls.${c.out && !c.seconds ? 'failed' : kindOf(c)}`)
const lasted = (c: PhoneCall): string => (c.seconds ? clockOf(c.seconds) : '')
function toggle(c: PhoneCall): void {
  opened.value = opened.value === c.id ? '' : c.id
  // 和你的那幾通，你本來就知道。
  if (opened.value && !c.ours) saw(c.mail ? t('his-phone.seen.mail', { name: c.name, text: c.mail }) : t('his-phone.seen.call', { name: c.name }))
}
const ask = (c: PhoneCall): string => (c.mail ? t('his-phone.ask.mail', { name: c.name, text: c.mail }) : t('his-phone.ask.call', { kind: kind(c), name: c.name, time: [when(c.at), lasted(c)].filter(Boolean).join(' ') }))
</script>

<template>
  <AppPage :title="t('his-phone.apps.calls')">
    <div v-for="c in data" :key="c.id" class="call" :data-kind="kindOf(c)" :data-ours="c.ours || undefined">
      <button type="button" class="row" data-part="list-row" :aria-expanded="opened === c.id" @click="toggle(c)">
        <Icon class="way" :name="c.mail ? 'mic' : 'call'" :size="17" />
        <span class="words"><b>{{ c.name }}</b><span>{{ [kind(c), c.mail ? t('his-phone.calls.mail') : lasted(c)].filter(Boolean).join(' · ') }}</span></span>
        <time>{{ when(c.at) }}</time>
      </button>
      <div v-if="opened === c.id" class="more">
        <p v-if="c.mail" class="mail"><span class="wave" aria-hidden="true"><i v-for="i in 28" :key="i" :style="{ height: `${28 + ((i * 37) % 61)}%` }" /></span>{{ c.mail }}</p>
        <AskButton :title="t('his-phone.apps.calls')" :note="`${kind(c)} ${c.name}`" :text="ask(c)" />
      </div>
    </div>
    <p v-if="!data.length" class="none">{{ t('common.empty') }}</p>
  </AppPage>
</template>

<style scoped>
@layer features {
  .call + .call { border-top: 1px solid rgb(var(--his-text-rgb) / 0.09); }
  .row { width: 100%; min-height: 66px; display: flex; align-items: center; gap: 13px; text-align: start; color: inherit; }
  .way { flex: none; color: rgb(var(--his-text-rgb) / 0.42); }
  [data-ours] .way { color: var(--his-accent); }
  .words { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; font-size: 13.5px; color: rgb(var(--his-text-rgb) / 0.58); }
  .words > * { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .words b { font-size: 17px; font-weight: 500; color: rgb(var(--his-text-rgb)); }
  [data-kind='missed'] .words b { color: var(--his-alert); }
  time { flex: none; font-size: 13px; font-variant-numeric: tabular-nums; color: rgb(var(--his-text-rgb) / 0.5); }
  .more { padding: 0 0 16px 30px; display: grid; justify-items: start; gap: 12px; animation: open 0.28s ease-out; }
  .mail { margin: 0; padding: 14px 16px; border-radius: 18px; background: var(--his-card); font-size: 15.5px; line-height: 1.7; }
  .wave { height: 26px; margin-bottom: 9px; display: flex; align-items: center; gap: 3px; color: var(--his-accent); }
  .wave i { flex: 0 1 3px; border-radius: 2px; background: currentColor; opacity: 0.75; }
  .none { padding: 60px 0; text-align: center; font-size: 15px; color: rgb(var(--his-text-rgb) / 0.55); }
  @keyframes open { from { opacity: 0; translate: 0 -6px; } }
  @media (prefers-reduced-motion: reduce) { .more { animation: none; } }
}
</style>
