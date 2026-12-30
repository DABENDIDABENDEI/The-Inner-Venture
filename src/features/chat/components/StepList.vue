<script setup lang="ts">
// Agent 模式做的幾步：用了什麼、結果是什麼，點一下看全文。要先問過你的，在這裡同意或不同意。
import { ref } from 'vue'
import type { AgentStep } from '@/core/agent'
import { useI18n } from '@/core/i18n'
import { Icon, type IconName } from '@/ui'

defineProps<{ steps: AgentStep[] }>()
const emit = defineEmits<{ decide: [stepId: string, yes: boolean] }>()
const { t } = useI18n()
const open = ref('')
const MARK: Partial<Record<AgentStep['state'], IconName>> = { done: 'check', failed: 'close', denied: 'block', waiting: 'question' }
</script>

<template>
  <div class="steps" data-part="agent-steps">
    <div v-for="s in steps" :key="s.id" class="step" :data-step="s.tool" :data-state="s.state">
      <button type="button" class="head" :disabled="!s.text" :aria-expanded="s.text ? open === s.id : undefined" @click="open = open === s.id ? '' : s.id">
        <Icon :name="s.icon as IconName" :size="18" class="ic" />
        <span class="main"><span class="label">{{ s.label }}</span><span v-if="s.brief || s.ask" class="note">{{ s.brief || s.ask }}</span></span>
        <span class="mark" role="img" :aria-label="t(`chat.agent.state.${s.state}`)"><Icon v-if="MARK[s.state]" :name="MARK[s.state]!" :size="14" :stroke-width="2.4" /></span>
      </button>
      <p v-if="open === s.id && s.text" class="text">{{ s.text }}</p>
      <div v-if="s.state === 'waiting'" class="ask">
        <button type="button" data-act="refuse" @click="emit('decide', s.id, false)">{{ t('chat.agent.refuse') }}</button>
        <button type="button" data-act="approve" class="yes" @click="emit('decide', s.id, true)">{{ t('chat.agent.approve') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
@layer features {
  .steps { align-self: flex-start; width: min(100% - 100px, 330px); margin-left: 50px; padding: 4px 12px; border: 1px solid var(--room-line, var(--ghost-border)); border-radius: 16px; background: var(--room-field, var(--ghost-bg)); color: var(--text); }
  .step + .step { border-top: 1px solid var(--hairline); }
  .head { width: 100%; min-height: 44px; display: flex; align-items: center; gap: 10px; padding: 7px 0; text-align: start; }
  .head:disabled { cursor: default; }
  .ic { flex: none; color: var(--accent); }
  .main { flex: 1; min-width: 0; display: grid; line-height: 1.45; }
  .label { font-size: 14px; }
  .note { font-size: 12.5px; color: var(--text-soft); overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow-wrap: anywhere; }
  .mark { flex: none; width: 18px; height: 18px; display: grid; place-items: center; color: var(--text-soft); }
  .step[data-state='done'] .mark { color: var(--accent); }
  .step[data-state='running'] .mark { border: 2px solid var(--hairline); border-top-color: var(--accent); border-radius: 50%; animation: turn 0.8s linear infinite; }
  .text { margin: 0 0 10px; padding: 9px 11px; max-height: 220px; overflow-y: auto; overscroll-behavior: contain; border-radius: 11px; background: var(--hairline); font-size: 12.5px; line-height: 1.65; white-space: pre-wrap; overflow-wrap: anywhere; }
  .ask { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 2px 0 10px; }
  .ask button { min-height: 38px; border: 1px solid var(--ghost-border); border-radius: 19px; font-size: 13.5px; }
  .ask .yes { border-color: transparent; background: var(--pill-bg); color: var(--pill-text); }
  @keyframes turn { to { rotate: 360deg; } }
  @media (prefers-reduced-motion: reduce) { .step[data-state='running'] .mark { animation-duration: 3s; } }
}
</style>
