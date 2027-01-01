<script setup lang="ts">
// 模型：存好幾個常用的，點一下換成那個。可以直接打名字，也可以從清單勾選；清單先用服務商的常用模型，按「取得模型列表」後換成 API 給的。
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { fetchModelIds, isNetworkError, providerInfo, setModel, setModels, type ApiProfile } from '@/core/ai'
import { GlassButton, Icon, TextField } from '@/ui'
import ModelPickSheet from './ModelPickSheet.vue'

const props = defineProps<{ profile: ApiProfile }>()
const { t } = useI18n()
const p = computed(() => props.profile)
const fetched = ref<string[]>([])
const busy = ref(false)
const status = ref<{ ok: boolean; text: string } | null>(null)
const picking = ref(false)
const list = computed(() => (fetched.value.length ? fetched.value : providerInfo(p.value.provider).models))
const saved = computed(() => p.value.models ?? [])
const typed = ref('')
function add(): void {
  setModel(p.value.id, typed.value)
  typed.value = ''
}

// 端點或密鑰換了，拉過的清單就不準了。
watch(() => [p.value.endpoint, p.value.apiKey, p.value.provider], () => { fetched.value = []; status.value = null })

async function pull(): Promise<void> {
  if (!p.value.endpoint || !p.value.apiKey) { status.value = { ok: false, text: t('shell.api.needEndpointKey') }; return }
  busy.value = true
  status.value = null
  try {
    fetched.value = await fetchModelIds(p.value)
    status.value = fetched.value.length
      ? { ok: true, text: t('shell.api.fetched', { n: fetched.value.length }) }
      : { ok: false, text: t('shell.api.noModels') }
    if (fetched.value.length) picking.value = true
  } catch (e) {
    status.value = { ok: false, text: isNetworkError(e) ? t('shell.api.cors') : t('shell.api.fetchFailed', { msg: (e as Error).message }) }
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="model" data-part="api-model">
    <div v-if="saved.length" class="saved" role="radiogroup" :aria-label="t('shell.api.model')">
      <div v-for="id in saved" :key="id" class="one">
        <button type="button" role="radio" class="use" :aria-checked="id === p.model" @click="setModel(p.id, id)">
          <span class="dot" :data-state="id === p.model ? 'on' : 'off'" aria-hidden="true"><Icon v-if="id === p.model" name="check" :size="13" /></span>
          <span class="id">{{ id }}</span>
        </button>
        <button type="button" class="drop" :aria-label="t('shell.api.dropModel', { name: id })" @click="setModels(p.id, saved.filter((m) => m !== id))"><Icon name="close" :size="15" /></button>
      </div>
    </div>
    <form class="add" @submit.prevent="add">
      <TextField v-model="typed" class="type" :placeholder="t('shell.api.modelPlaceholder')" />
      <GlassButton variant="ghost" size="sm" type="submit" :disabled="!typed.trim()">{{ t('common.add') }}</GlassButton>
    </form>
    <div class="btns">
      <button type="button" class="chip" :disabled="!list.length" @click="picking = true"><Icon name="list" :size="15" />{{ t('shell.api.pickModel') }}</button>
      <button type="button" class="chip" :disabled="busy" @click="pull"><Icon name="refresh" :size="15" :class="{ spin: busy }" />{{ t(busy ? 'shell.api.fetching' : 'shell.api.fetch') }}</button>
    </div>
    <p v-if="status" class="hint" :data-state="status.ok ? 'ok' : 'error'" role="status">{{ status.text }}</p>
    <ModelPickSheet v-model:open="picking" :list="list" :chosen="saved" @save="setModels(p.id, $event)" />
  </div>
</template>

<style scoped>
@layer components {
  .model { display: flex; flex-direction: column; gap: 10px; padding: 14px var(--row-pad); }
  .saved { display: flex; flex-direction: column; gap: 6px; }
  .one { display: flex; align-items: center; border: 1px solid var(--ghost-border); border-radius: 15px; background: var(--ghost-bg); }
  .use { flex: 1; min-width: 0; min-height: 44px; padding: 8px 4px 8px 14px; display: flex; align-items: center; gap: 12px; text-align: left; color: inherit; }
  .dot { flex: none; width: 20px; height: 20px; display: grid; place-items: center; border: 1.5px solid var(--ghost-border); border-radius: 50%; }
  .dot[data-state='on'] { border-color: transparent; background: var(--pill-bg); color: var(--pill-text); }
  .id { min-width: 0; font-size: 13.5px; line-height: 1.4; overflow-wrap: anywhere; }
  .drop { flex: none; width: 44px; height: 44px; display: grid; place-items: center; color: var(--text-soft); }
  .add { display: flex; align-items: center; gap: 8px; }
  .type { flex: 1; min-width: 0; }
  .btns { display: flex; gap: 8px; }
  .chip { flex: 1; height: 36px; display: flex; align-items: center; justify-content: center; gap: 6px; border-radius: 18px; border: 1px solid var(--ghost-border); background: var(--ghost-bg); color: inherit; font-size: 12.5px; }
  .chip:disabled { opacity: 0.5; }
  .spin { animation: spin 0.9s linear infinite; }
  @keyframes spin { to { rotate: 360deg; } }
  .hint { margin: 0 8px; font-size: 11px; }
  .hint[data-state='ok'] { color: var(--ok); }
  .hint[data-state='error'] { color: var(--danger); }
}
</style>
