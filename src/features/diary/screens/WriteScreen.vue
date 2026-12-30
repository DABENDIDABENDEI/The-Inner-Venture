<script setup lang="ts">
// 寫日記：就寫在紙上。字用你的筆跡；天氣、心情、貼紙、夾一張小紙條都可以不填。
import { computed, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { penOf, setPen, STICKERS, type Pen, type Sticker } from '@/core/paper'
import { AppScreen, AsyncBlock, GlassButton, Icon, PaperSheet, PenPick, showToast, StickerArt, UnsavedDialog, useBack, useLeaveGuard } from '@/ui'
import WriteExtras from '../components/WriteExtras.vue'
import { useBook } from '../composables/useBook'
import { diaryRepo } from '../logic/flow'

const MAX = 4000
const { t } = useI18n()
const { query } = useRoute()
const id = String(query.with ?? '')
const editing = query.id ? String(query.id) : undefined
const { book, pages, loading, error, reload } = useBook(id)
const back = useBack(() => `/app/diary/book?with=${id}`)
const form = reactive({ text: '', weather: '', mood: '', tucked: '', stickers: [] as Sticker[] })
const extras = ref(false)
const pens = ref(false)
const pen = ref<Pen>(penOf('me'))
const saved = ref('')
const key = computed(() => JSON.stringify(form))
const dirty = computed(() => !!saved.value && key.value !== saved.value)
let filled = false
watch([book, pages] as const, ([has, rows]) => {
  if (filled || !has) return
  filled = true
  const old = rows.find((p) => p.id === editing && !p.given)
  if (old) Object.assign(form, { text: old.text, weather: old.weather ?? '', mood: old.mood ?? '', tucked: old.tucked ?? '', stickers: [...old.stickers] })
  saved.value = key.value
}, { immediate: true })
watch(pen, (p) => setPen('me', p))

async function save(): Promise<boolean> {
  if (!form.text.trim()) { showToast(t('diary.write.empty'), 'error'); return false }
  const [weather, mood, tucked] = [form.weather.trim(), form.mood.trim(), form.tucked.trim()]
  try {
    await (await diaryRepo()).save({ id: editing, characterId: id, text: form.text.trim(), weather: weather || undefined, mood: mood || undefined, tucked: tucked || undefined, stickers: [...form.stickers] })
    saved.value = key.value
    return true
  } catch { showToast(t('common.error'), 'error'); return false }
}
const { asking, discard, leave } = useLeaveGuard(() => dirty.value)
const saveThenLeave = async (): Promise<void> => { if (await save()) leave() }
const done = async (): Promise<void> => { if (await save()) await back() }
const toggle = (s: Sticker): void => { form.stickers = form.stickers.includes(s) ? form.stickers.filter((x) => x !== s) : [...form.stickers, s].slice(-3) }
</script>

<template>
  <AppScreen screen="diary-write" feature="diary" :title="t('diary.write.title')" :back-to="`/app/diary/book?with=${id}`">
    <template #end><GlassButton size="sm" data-act="save" @click="done">{{ t('common.done') }}</GlassButton></template>
    <AsyncBlock :loading="loading" :error="error" :empty="!book" @retry="reload">
      <PaperSheet v-if="book" class="page" :sheet="book.sheet" :pen="pen">
        <div class="feel">
          <input v-model="form.weather" :aria-label="t('diary.write.weather')" :placeholder="t('diary.write.weather')" maxlength="12">
          <input v-model="form.mood" :aria-label="t('diary.write.mood')" :placeholder="t('diary.write.mood')" maxlength="14">
        </div>
        <div class="grow" :data-text="form.text"><textarea v-model="form.text" :aria-label="t('diary.write.text')" :placeholder="t('diary.write.ph')" :maxlength="MAX" /></div>
        <div v-if="form.stickers.length" class="on"><StickerArt v-for="s in form.stickers" :key="s" :name="s" :size="50" /></div>
        <p v-if="form.tucked.trim()" class="slip">{{ t('diary.write.hasTucked') }}</p>
      </PaperSheet>
    </AsyncBlock>
    <template #bottom>
      <div class="tools">
        <button type="button" data-act="pen" @click="pens = true"><Icon name="edit" :size="20" />{{ t('common.paper.pen') }}</button>
        <button type="button" data-act="extras" @click="extras = true"><Icon name="plus" :size="20" />{{ t('diary.write.extras') }}</button>
      </div>
    </template>
    <PenPick v-model:open="pens" v-model="pen" />
    <WriteExtras v-model:open="extras" v-model:tucked="form.tucked" :stickers="STICKERS" :chosen="form.stickers" @toggle="toggle" />
    <UnsavedDialog v-model:open="asking" @save="saveThenLeave" @discard="discard" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .page { width: min(100%, 620px); min-height: calc(100% - 26px); margin: 14px auto 12px; display: flex; flex-direction: column; }
  input, textarea { min-width: 0; width: 100%; padding: 0; border: 0; border-radius: 0; background: none; color: inherit; font: inherit; letter-spacing: inherit; outline: none; }
  input::placeholder, textarea::placeholder { color: inherit; opacity: 0.45; }
  .feel { display: flex; gap: 16px; margin-bottom: var(--line); font-size: 0.86em; }
  .feel input { height: var(--line); }
  .feel input:focus-visible { box-shadow: 0 1px 0 currentColor; }
  /* 輸入框跟著字變高：同一格裡放一份一樣的字撐開。 */
  .grow { flex: 1; display: grid; }
  .grow::after { content: attr(data-text) ' '; visibility: hidden; white-space: pre-wrap; overflow-wrap: anywhere; }
  .grow > textarea, .grow::after { grid-area: 1 / 1; }
  textarea { min-height: calc(var(--line) * 8); resize: none; overflow: hidden; line-height: var(--line); overflow-wrap: anywhere; }
  .on { display: flex; justify-content: flex-end; gap: 12px; padding-top: 20px; }
  .slip { margin: 14px 0 0; font: 12.5px/1.6 var(--font-ui); opacity: 0.7; }
  .tools { display: flex; justify-content: center; gap: 10px; }
  .tools button { min-height: 44px; padding: 0 20px; display: flex; align-items: center; gap: 7px; font-size: 14px; border: 1px solid var(--ghost-border); border-radius: 22px; background: var(--ghost-bg); }
}
</style>
