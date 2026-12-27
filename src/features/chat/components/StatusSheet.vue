<script setup lang="ts">
// 角色狀態：改現在的狀態、心情、心情語，挑名字下面要顯示哪些、多久換一次、回覆時寫什麼。
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, SegPick, TextField, showToast, useDraft } from '@/ui'
import { barOf, saveBarForAll } from '../data/statusBar'
import { EVERY, KINDS } from '../logic/statusBar'
import type { ChatContact, ContactPatch, StatusBar, StatusKind } from '../types'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ contact?: ChatContact }>()
const emit = defineEmits<{ save: [patch: ContactPatch] }>()
const { t } = useI18n()
const NAMES = { char: '{{char}}', user: '{{user}}' }
const form = reactive({ status: '', mood: '', line: '', show: [] as StatusKind[], custom: '', typing: '', every: '10' })
const { dirty, mark } = useDraft(() => form)
/** 開著的時候他剛好更新了，不蓋掉你正在寫的。 */
watch([open, () => props.contact], () => {
  if (!open.value || !props.contact || dirty.value) return
  const { status, mood } = props.contact
  const bar = barOf(props.contact)
  Object.assign(form, { status, mood: mood?.name ?? '', line: mood?.line ?? '', ...bar, every: String(bar.every) })
  mark()
}, { immediate: true })

const times = computed(() => EVERY.map((n) => ({ v: String(n), label: n ? t('chat.status.seconds', { n }) : t('chat.status.onUpdate') })))
function toggle(kind: StatusKind): void {
  form.show = KINDS.filter((k) => form.show.includes(k) !== (k === kind))
}
const bar = (): StatusBar => ({ show: [...form.show], custom: form.custom, typing: form.typing, every: Number(form.every) })
function save(): void {
  const old = props.contact?.mood
  const [name, line] = [form.mood.trim(), form.line.trim()]
  const mood = name === (old?.name ?? '') && line === (old?.line ?? '') ? {} : { mood: { name, line, at: Date.now() } }
  emit('save', { status: form.status.trim(), ...mood, statusBar: bar() })
  mark()
  open.value = false
}
const busy = ref(false)
async function saveAll(): Promise<void> {
  busy.value = true
  try {
    await saveBarForAll(bar())
    save()
    showToast(t('chat.status.allDone'))
  } catch { showToast(t('common.error'), 'error') } finally { busy.value = false }
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('chat.status.title')" :dirty="dirty" @save="save" @discard="mark">
    <div class="form" data-set="status">
      <TextField v-model="form.status" :label="t('chat.status.kinds.status')" :placeholder="t('chat.status.online')" />
      <TextField v-model="form.mood" :label="t('chat.status.kinds.mood')" :placeholder="t('chat.status.moodAsk')" />
      <TextField v-model="form.line" :label="t('chat.status.kinds.line')" :placeholder="t('chat.status.lineAsk')" />
      <p v-if="contact?.characterId">{{ t('chat.bond.hint') }}</p>
      <h3>{{ t('chat.status.show') }}</h3>
      <div class="kinds" role="group" :aria-label="t('chat.status.show')">
        <button v-for="k in KINDS" :key="k" type="button" :data-kind="k" :aria-pressed="form.show.includes(k)" @click="toggle(k)">{{ t(`chat.status.kinds.${k}`) }}</button>
      </div>
      <TextField v-if="form.show.includes('custom')" v-model="form.custom" data-field="custom" multiline :rows="3" :label="t('chat.status.custom')" :placeholder="t('chat.status.customAsk')" />
      <h3>{{ t('chat.status.every') }}</h3>
      <SegPick v-model="form.every" block :label="t('chat.status.every')" :options="times" />
      <TextField v-model="form.typing" data-field="typing" multiline :rows="3" :label="t('chat.status.typing')" :placeholder="t('chat.typingNow')" />
      <p>{{ t('chat.status.typingHint', NAMES) }}</p>
    </div>
    <template #actions>
      <div class="btns">
        <GlassButton variant="ghost" data-act="all" :disabled="busy" @click="saveAll">{{ t('chat.status.all') }}</GlassButton>
        <GlassButton block :disabled="!dirty || busy" @click="save">{{ t('common.save') }}</GlassButton>
      </div>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 12px; padding-bottom: 6px; }
  h3 { margin-top: 6px; font-size: 12px; font-weight: var(--weight-regular); letter-spacing: 1px; opacity: 0.85; }
  p { font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .kinds { display: flex; flex-wrap: wrap; gap: 8px; }
  .kinds button { min-height: 36px; padding: 0 14px; border: 1px solid var(--ghost-border); border-radius: 18px; background: var(--ghost-bg); font-size: 13px; }
  .kinds button[aria-pressed='true'] { border-color: transparent; background: var(--pill-bg); color: var(--pill-text); text-shadow: none; }
  .btns { display: flex; gap: 10px; }
  .btns > :first-child { flex: none; }
}
</style>
