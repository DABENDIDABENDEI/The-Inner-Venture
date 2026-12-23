<script setup lang="ts">
// 配置的連線欄位：名字、提供者、端點（可以從剪貼簿一次填好端點和密鑰）、密鑰（預設藏起來）。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { PROVIDERS, parseEndpointAndKey, providerInfo, type ApiProfile, type Provider } from '@/core/ai'
import { Icon, TextField } from '@/ui'
import ChoiceSheet from '../ChoiceSheet.vue'

const props = defineProps<{ profile: ApiProfile }>()
const emit = defineEmits<{ provider: [] }>()
const { t } = useI18n()
const p = computed(() => props.profile)
const showKey = ref(false)
const picking = ref(false)
const pasteHint = ref<{ ok: boolean; text: string } | null>(null)
const providerName = (id: Provider): string => providerInfo(id).name || t('shell.api.custom')
const options = computed(() => PROVIDERS.map((x) => ({ id: x.id, label: providerName(x.id), sub: x.endpoint })))
const provider = computed({
  get: () => p.value.provider,
  set: (id: string) => {
    const info = providerInfo(id as Provider)
    Object.assign(p.value, { provider: info.id, ...(info.endpoint ? { endpoint: info.endpoint } : {}), ...(info.models[0] ? { model: info.models[0] } : {}) })
    emit('provider')
  },
})

async function paste(): Promise<void> {
  try {
    const found = parseEndpointAndKey(await navigator.clipboard.readText())
    if (found.endpoint) p.value.endpoint = found.endpoint
    if (found.apiKey) p.value.apiKey = found.apiKey
    const ok = !!(found.endpoint || found.apiKey)
    pasteHint.value = { ok, text: t(ok ? 'shell.api.pasted' : 'shell.api.pasteNone') }
  } catch {
    pasteHint.value = { ok: false, text: t('shell.api.pasteDenied') }
  }
}
</script>

<template>
  <div class="fields" data-part="api-connection">
    <TextField v-model="p.name" :label="t('shell.api.name')" />
    <button type="button" class="pick" @click="picking = true">
      <span class="lbl">{{ t('shell.api.provider') }}</span>
      <span class="val">{{ providerName(p.provider) }}</span>
      <Icon name="down" :size="16" />
    </button>
    <div class="ep">
      <TextField v-model="p.endpoint" :label="t('shell.api.endpoint')" type="url" placeholder="https://api.openai.com/v1" />
      <button type="button" class="link" @click="paste"><Icon name="paste" :size="14" />{{ t('shell.api.paste') }}</button>
    </div>
    <p class="hint" :data-state="pasteHint ? (pasteHint.ok ? 'ok' : 'error') : undefined">{{ pasteHint?.text ?? t('shell.api.endpointHint') }}</p>
    <div class="key">
      <TextField v-model="p.apiKey" :label="t('shell.api.key')" :type="showKey ? 'text' : 'password'" placeholder="sk-..." />
      <button type="button" class="eye" :aria-label="t(showKey ? 'shell.api.hideKey' : 'shell.api.showKey')" @click="showKey = !showKey">
        <Icon :name="showKey ? 'eye-off' : 'eye'" :size="18" />
      </button>
    </div>
    <ChoiceSheet v-model:open="picking" v-model="provider" :title="t('shell.api.provider')" :options="options" />
  </div>
</template>

<style scoped>
@layer components {
  .fields { display: flex; flex-direction: column; gap: 12px; padding: 14px var(--row-pad); }
  .pick { display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 16px; border-radius: 22px; border: 1px solid var(--glass-border); background: var(--ghost-bg); color: inherit; }
  .lbl { flex: 1; text-align: left; font-size: 13px; opacity: 0.85; }
  .val { font-size: 14px; }
  .ep, .key { position: relative; }
  .link { position: absolute; top: -2px; right: 4px; display: flex; align-items: center; gap: 4px; font-size: 12px; color: inherit; opacity: 0.85; }
  .hint { margin: -6px 8px 0; font-size: 11px; opacity: 0.75; }
  .hint[data-state='ok'] { color: var(--ok); opacity: 1; }
  .hint[data-state='error'] { color: var(--danger); opacity: 1; }
  .key :deep(input) { padding-right: 46px; }
  .eye { position: absolute; right: 6px; bottom: 4px; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; color: inherit; opacity: 0.8; }
}
</style>
