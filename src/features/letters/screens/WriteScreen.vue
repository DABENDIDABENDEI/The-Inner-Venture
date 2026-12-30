<script setup lang="ts">
// 寫信：直接寫在信紙上。收件人是角色或未來的自己；草稿自動留著，寄出去才清掉。
import { computed, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { formatDateTime, useI18n } from '@/core/i18n'
import { penOf, setPen, type Pen, type Sheet, type Sticker } from '@/core/paper'
import { readSetting, writeSetting } from '@/core/storage'
import { AppScreen, AsyncBlock, BottomSheet, GlassButton, Icon, PaperSheet, PenPick, showToast, useBack } from '@/ui'
import LookSheet from '../components/LookSheet.vue'
import ToSheet from '../components/ToSheet.vue'
import WhenPick from '../components/WhenPick.vue'
import { useLetters } from '../composables/useLetters'
import { send } from '../logic/post'
import { lookFor } from '../logic/write'
import type { Envelope, LetterDraft } from '../types'

const KEY = 'letters.draft'
const { t } = useI18n()
const { query } = useRoute()
const back = useBack(() => '/app/letters/home')
const { cards, nameOf, loading, error, reload } = useLetters()
const form = reactive<LetterDraft>({ to: '', title: '', body: '', ...lookFor('me'), ...readSetting<Partial<LetterDraft>>(KEY, {}) })
if (query.with) form.to = String(query.with)
watch(loading, (on) => {
  if (!on && !cards.value.some((c) => c.id === form.to) && form.to !== 'me') form.to = cards.value[0]?.id ?? 'me'
}, { immediate: true })
watch(form, () => writeSetting(KEY, form.body.trim() || form.title.trim() ? { ...form } : {}), { deep: true })

const open = ref<'' | 'to' | 'look' | 'pen' | 'send'>('')
const shown = (name: 'to' | 'look' | 'pen' | 'send') => computed({ get: () => open.value === name, set: (on: boolean) => { open.value = on ? name : '' } })
const [to, looks, pens, sending] = [shown('to'), shown('look'), shown('pen'), shown('send')]
const pen = ref<Pen>(penOf('me'))
watch(pen, (p) => setPen('me', p))
const toName = computed(() => (form.to === 'me' ? t('letters.future') : nameOf(form.to)))
const at = ref<number>()
const busy = ref(false)
const set = (patch: { sheet?: Sheet; envelope?: Envelope; stamp?: Sticker }): void => { Object.assign(form, patch) }

function ready(): void {
  if (form.body.trim()) sending.value = true
  else showToast(t('letters.write.empty'), 'error')
}
async function post(): Promise<void> {
  if (!at.value || busy.value) return
  busy.value = true
  try {
    const sent = await send({ ...form, title: form.title.trim(), body: form.body.trim() }, at.value)
    Object.assign(form, { title: '', body: '' })
    sending.value = false
    showToast(sent.arriveAt > Date.now() ? t('letters.write.sent', { time: formatDateTime(new Date(sent.arriveAt)) }) : t('letters.write.arrived'))
    await back()
  } catch { showToast(t('common.error'), 'error') } finally { busy.value = false }
}
</script>

<template>
  <AppScreen screen="letters-write" feature="letters" :title="t('letters.write.title')" back-to="/app/letters/home">
    <template #end><GlassButton size="sm" data-act="next" @click="ready">{{ t('letters.write.next') }}</GlassButton></template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <button type="button" class="to" data-act="to" @click="to = true"><span>{{ t('letters.write.to') }}</span><b>{{ toName }}</b><Icon name="down" :size="16" /></button>
      <PaperSheet class="page" :sheet="form.sheet" :pen="pen">
        <input v-model="form.title" class="title" :aria-label="t('letters.write.subject')" :placeholder="t('letters.write.subject')" maxlength="24">
        <div class="grow" :data-text="form.body"><textarea v-model="form.body" :aria-label="t('letters.write.body')" :placeholder="t('letters.write.ph')" maxlength="4000" /></div>
      </PaperSheet>
    </AsyncBlock>
    <template #bottom>
      <div class="tools">
        <button type="button" data-act="pen" @click="pens = true"><Icon name="edit" :size="20" />{{ t('common.paper.pen') }}</button>
        <button type="button" data-act="look" @click="looks = true"><Icon name="palette" :size="20" />{{ t('letters.write.look') }}</button>
      </div>
    </template>
    <PenPick v-model:open="pens" v-model="pen" />
    <LookSheet v-model:open="looks" :draft="form" :from="nameOf('me')" :to="toName" @set="set" />
    <ToSheet v-model:open="to" :cards="cards" :current="form.to" @pick="form.to = $event" />
    <BottomSheet v-model:open="sending" :title="t('letters.write.send')">
      <WhenPick v-model="at" :start="form.to === 'me' ? 'month' : 'soon'" />
      <template #actions><GlassButton block size="lg" data-act="send" :disabled="!at || busy" @click="post">{{ t('letters.write.go', { name: toName }) }}</GlassButton></template>
    </BottomSheet>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .to { min-height: 44px; margin: 0 auto; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 0 16px; font-size: 14px; }
  .to span { color: var(--text-soft); }
  .to b { font-weight: 500; }
  .page { width: min(100%, 620px); min-height: calc(100% - 80px); margin: 12px auto; display: flex; flex-direction: column; }
  input, textarea { min-width: 0; width: 100%; padding: 0; border: 0; border-radius: 0; background: none; color: inherit; font: inherit; letter-spacing: inherit; outline: none; }
  input::placeholder, textarea::placeholder { color: inherit; opacity: 0.45; }
  .title { height: var(--line); margin-bottom: var(--line); font-size: 1.12em; }
  .title:focus-visible { box-shadow: 0 1px 0 currentColor; }
  /* 輸入框跟著字變高：同一格裡放一份一樣的字撐開。 */
  .grow { flex: 1; display: grid; }
  .grow::after { content: attr(data-text) ' '; visibility: hidden; white-space: pre-wrap; overflow-wrap: anywhere; }
  .grow > textarea, .grow::after { grid-area: 1 / 1; }
  textarea { min-height: calc(var(--line) * 8); resize: none; overflow: hidden; line-height: var(--line); overflow-wrap: anywhere; }
  .tools { display: flex; justify-content: center; gap: 10px; }
  .tools button { min-height: 44px; padding: 0 20px; display: flex; align-items: center; gap: 7px; font-size: 14px; border: 1px solid var(--ghost-border); border-radius: 22px; background: var(--ghost-bg); }
}
</style>
