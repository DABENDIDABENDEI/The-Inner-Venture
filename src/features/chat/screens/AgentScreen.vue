<script setup lang="ts">
// Agent 模式：這段對話要不要用、可以怎麼說、最多用幾次 API、每個工具能不能直接用。工具由各功能登記，這裡不認得它們。
import { computed, onMounted, ref, shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import { agentLimit, allTools, LIMITS, permissionOf, setAgentLimit, setPermission, toolsFor } from '@/core/agent'
import { aiReady } from '@/core/ai'
import { installed, loadRepo, type Permission } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, Icon, SegPick, showToast, ToggleSwitch, useBack, type IconName } from '@/ui'
import { putDraft } from '../composables/useDraft'
import type { ChatRepo } from '../data/repo'
import type { ChatContact } from '../types'

const { t } = useI18n()
const id = String(useRoute().query.id ?? '')
const room = id ? `/app/chat/room?id=${encodeURIComponent(id)}` : '/app/chat/home'
const back = useBack(() => room)
const contact = shallowRef<ChatContact>()
const loading = ref(true)
const error = ref<unknown>(null)
const EXAMPLES = ['weekend', 'recall', 'songs', 'busy'] as const
const PERMISSIONS = computed(() => (['allow', 'ask', 'deny'] as const).map((v) => ({ v: v as Permission, label: t(`chat.agent.${v}`) })))
const limits = computed(() => LIMITS.map((n) => ({ v: String(n), label: t('chat.agent.times', { n }) })))
const limit = computed({ get: () => String(agentLimit.value), set: (v) => setAgentLimit(Number(v)) })
const open = computed(() => new Set(toolsFor(contact.value?.links).map((x) => x.name)))
const groups = computed(() => installed.value.map((f) => ({ id: f.id, name: t(f.name), items: allTools.value.filter((x) => x.app === f.id) })).filter((g) => g.items.length))

const repo = (): Promise<ChatRepo> => loadRepo<ChatRepo>('chat')
async function load(): Promise<void> {
  loading.value = true
  error.value = null
  try { if (id) contact.value = await (await repo()).getContact(id) } catch (err) { error.value = err } finally { loading.value = false }
}
const on = computed({
  get: () => !!contact.value?.agent,
  set: (agent) => {
    if (!contact.value) return
    contact.value = { ...contact.value, agent }
    void repo().then((r) => r.update(id, { agent })).catch(() => showToast(t('common.error'), 'error'))
  },
})
/** 放進輸入框，還可以改了再送。 */
function say(text: string): void {
  if (!id) return
  if (!on.value) on.value = true
  putDraft(id, text)
  void back()
}
onMounted(load)
</script>

<template>
  <AppScreen screen="chat-agent" feature="chat" :title="t('chat.agent.title')" help="" :back-to="room">
    <AsyncBlock :loading="loading" :error="error" @retry="load">
      <div class="page">
        <section class="card">
          <p class="lead">{{ t('chat.agent.intro') }}</p>
          <label v-if="contact" class="use"><span>{{ t('chat.agent.use') }}</span><ToggleSwitch v-model="on" :label="t('chat.agent.use')" /></label>
          <p v-if="!aiReady" class="soft">{{ t('chat.agent.noApi') }}<RouterLink to="/settings/api">{{ t('chat.agent.setApi') }}</RouterLink></p>
          <p v-else class="soft">{{ t('chat.agent.cost') }}</p>
        </section>
        <section v-if="contact" class="part">
          <h2>{{ t('chat.agent.examples') }}</h2>
          <button v-for="x in EXAMPLES" :key="x" type="button" class="say" :data-example="x" @click="say(t(`chat.agent.ex.${x}`))"><span>{{ t(`chat.agent.ex.${x}`) }}</span><Icon name="forward" :size="16" /></button>
        </section>
        <section class="part">
          <h2>{{ t('chat.agent.limit') }}</h2>
          <SegPick v-model="limit" block :options="limits" :label="t('chat.agent.limit')" />
          <p class="soft">{{ t('chat.agent.limitHint') }}</p>
        </section>
        <section class="part">
          <h2>{{ t('chat.agent.tools') }}</h2>
          <p class="soft">{{ t('chat.agent.toolsHint') }}</p>
          <div v-for="g in groups" :key="g.id" class="card tools">
            <h3>{{ g.name }}</h3>
            <div v-for="x in g.items" :key="x.name" class="tool" :data-tool="x.name">
              <Icon :name="x.icon as IconName" :size="19" />
              <span class="what">{{ t(x.label) }}<small>{{ contact && !open.has(x.name) && permissionOf(x) !== 'deny' ? t('chat.agent.shut') : t(`chat.agent.${x.kind}`) }}</small></span>
              <SegPick :model-value="permissionOf(x)" :options="PERMISSIONS" :label="t(x.label)" @update:model-value="setPermission(x.name, $event)" />
            </div>
          </div>
        </section>
      </div>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .page { max-width: 620px; margin: 0 auto; display: grid; grid-template-columns: minmax(0, 1fr); gap: 22px; padding-bottom: 24px; }
  .card { display: grid; gap: 12px; padding: 16px; border: 1px solid var(--row-border); border-radius: 20px; background: var(--row-bg); }
  .lead, .soft { margin: 0; line-height: 1.7; }
  .lead { font-size: 15px; }
  .soft { font-size: 13px; color: var(--text-soft); }
  .soft a { margin-left: 6px; color: var(--accent); }
  .use { min-height: 44px; display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 16px; }
  .part { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; }
  h2, h3 { margin: 0; font-weight: 600; }
  h2 { font-size: 16px; }
  h3 { font-size: 13px; color: var(--text-soft); }
  .say { min-height: 46px; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 11px 14px; border: 1px solid var(--row-border); border-radius: 15px; background: var(--row-bg); font-size: 14.5px; line-height: 1.55; text-align: start; }
  .say svg { flex: none; color: var(--text-soft); }
  .tools { gap: 4px; }
  .tool { min-height: 54px; display: flex; align-items: center; gap: 10px; }
  .tool + .tool { border-top: 1px solid var(--hairline); }
  .tool svg { flex: none; color: var(--accent); }
  .tool :deep([data-part='segment']) { flex: none; }
  .what { flex: 1; min-width: 0; font-size: 14.5px; line-height: 1.5; }
  small { display: block; font-size: 12px; color: var(--text-soft); }
  @container phone (max-width: 400px) { .tool { padding: 6px 0; } .tool :deep([data-part='segment'] button) { padding: 0 8px; } }
}
</style>
