<script setup lang="ts">
// 請角色寫信：選誰寫、想聊什麼（可以不填）、哪天送到。
import { computed, ref, watch } from 'vue'
import { aiReady } from '@/core/ai'
import { formatDateTime, useI18n } from '@/core/i18n'
import { companionFor, listCharacters } from '@/core/identity'
import { BottomSheet, CompanionSheet, GlassButton, ListRow, showToast, TextField } from '@/ui'
import { ask, writing } from '../logic/post'
import WhenPick from './WhenPick.vue'

const open = defineModel<boolean>('open', { required: true })
const { t } = useI18n()
const who = ref('')
const name = ref('')
const topic = ref('')
const at = ref<number>()
const choosing = ref(false)
const busy = computed(() => !!writing[who.value])
async function choose(id: string): Promise<void> {
  who.value = id
  name.value = (await listCharacters()).find((c) => c.id === id)?.name ?? ''
}
watch(open, async (on) => { if (on && !who.value) { const card = await companionFor('letters'); if (card) await choose(card.id) } })
async function send(): Promise<void> {
  if (!who.value || !at.value) return
  try {
    const letter = await ask(who.value, topic.value.trim(), at.value)
    if (!letter) return
    if (letter.arriveAt > Date.now()) showToast(t('letters.ask.done', { time: formatDateTime(new Date(letter.arriveAt)) }))
    topic.value = ''
    open.value = false
  } catch { showToast(t('letters.ask.failed'), 'error') }
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('letters.ask.open')">
    <div class="form" data-set="ask">
      <ListRow as="button" type="button" class="who" data-act="who" :title="t('letters.ask.who')" @click="choosing = true"><template #trail>{{ name || t('letters.ask.pick') }}</template></ListRow>
      <TextField v-model="topic" :label="t('letters.ask.topic')" :placeholder="t('letters.ask.topicPh')" />
      <WhenPick v-model="at" />
      <p v-if="!aiReady" class="api">{{ t('letters.ask.noApi') }}<RouterLink to="/settings/api">{{ t('letters.setup') }}</RouterLink></p>
    </div>
    <CompanionSheet v-model:open="choosing" place="letters" :title="t('letters.ask.who')" :current="who" @pick="choose" />
    <template #actions><GlassButton block size="lg" data-act="send" :disabled="!who || !at || busy || !aiReady" @click="send">{{ busy ? t('letters.ask.busy', { name }) : t('letters.ask.go') }}</GlassButton></template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .form { display: grid; gap: 18px; }
  .who { width: 100%; text-align: start; }
  .api { margin: 0; font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .api a { margin-left: 6px; color: var(--accent); }
}
</style>
