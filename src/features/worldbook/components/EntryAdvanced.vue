<script setup lang="ts">
// 進階設定（預設收合）：次要關鍵字、掃描深度、插入身分、優先級、觸發機率、遞迴掃描、冷卻與持續回合。
import { computed } from 'vue'
import { KEY_LOGICS, type EntrySettings, type KeyLogic } from '@/core/prompt'
import { useI18n } from '@/core/i18n'
import { Icon, TextField, ToggleSwitch } from '@/ui'
import ChoicePills from './ChoicePills.vue'
import NumberStepper from './NumberStepper.vue'

type Role = EntrySettings['role']
const secondary = defineModel<string>('secondary', { required: true })
const logic = defineModel<KeyLogic>('logic', { required: true })
const scanDepth = defineModel<number>('scanDepth', { required: true })
const role = defineModel<Role>('role', { required: true })
const priority = defineModel<number>('priority', { required: true })
const probability = defineModel<number>('probability', { required: true })
const recursive = defineModel<boolean>('recursive', { required: true })
const cooldown = defineModel<number>('cooldown', { required: true })
const duration = defineModel<number>('duration', { required: true })
const { t } = useI18n()
const roles = computed(() => (['system', 'user', 'assistant'] as const).map((id) => ({ id, label: t('worldbook.roles.' + id) })))
const logics = computed(() => KEY_LOGICS.map((id) => ({ id, label: t('worldbook.logics.' + id) })))
</script>

<template>
  <details class="advanced">
    <summary class="toggle">
      <span>{{ t('worldbook.advanced') }}</span>
      <Icon name="down" :size="16" class="chev" />
    </summary>
    <div class="inner">
      <div class="item wide">
        <TextField v-model="secondary" class="full" :label="t('worldbook.fields.secondary')" :placeholder="t('worldbook.keysPh')" />
        <ChoicePills v-if="secondary.trim()" v-model="logic" :options="logics" :label="t('worldbook.fields.secondary')" />
        <small>{{ t('worldbook.advHints.secondary') }}</small>
      </div>
      <div class="item wide">
        <span class="name">{{ t('worldbook.fields.role') }}</span>
        <ChoicePills v-model="role" :options="roles" :label="t('worldbook.fields.role')" />
        <small>{{ t('worldbook.advHints.role') }}</small>
      </div>
      <div class="pairs">
        <div class="item">
          <span class="name">{{ t('worldbook.fields.scanDepth') }}</span>
          <NumberStepper v-model="scanDepth" :label="t('worldbook.fields.scanDepth')" :min="1" :max="9999" />
          <small>{{ t('worldbook.advHints.scanDepth') }}</small>
        </div>
        <div class="item">
          <span class="name">{{ t('worldbook.fields.priority') }}</span>
          <NumberStepper v-model="priority" :label="t('worldbook.fields.priority')" :min="0" :max="9999" />
          <small>{{ t('worldbook.advHints.priority') }}</small>
        </div>
        <div class="item">
          <span class="name">{{ t('worldbook.fields.probability') }}</span>
          <NumberStepper v-model="probability" :label="t('worldbook.fields.probability')" :min="0" :max="100" unit="%" />
          <small>{{ t('worldbook.advHints.probability') }}</small>
        </div>
        <div class="item">
          <span class="name">{{ t('worldbook.fields.duration') }}</span>
          <NumberStepper v-model="duration" :label="t('worldbook.fields.duration')" :min="0" :max="9999" />
          <small>{{ t('worldbook.advHints.duration') }}</small>
        </div>
        <div class="item">
          <span class="name">{{ t('worldbook.fields.cooldown') }}</span>
          <NumberStepper v-model="cooldown" :label="t('worldbook.fields.cooldown')" :min="0" :max="9999" />
          <small>{{ t('worldbook.advHints.cooldown') }}</small>
        </div>
      </div>
      <div class="switch-row">
        <span class="text"><span class="name">{{ t('worldbook.fields.recursive') }}</span><small>{{ t('worldbook.advHints.recursive') }}</small></span>
        <ToggleSwitch v-model="recursive" :label="t('worldbook.fields.recursive')" />
      </div>
    </div>
  </details>
</template>

<style scoped>
@layer features {
  .advanced { margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--hairline); container-type: inline-size; }
  .toggle {
    display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px;
    font-size: 13px; letter-spacing: 1px; cursor: pointer; list-style: none; -webkit-user-select: none; user-select: none; border-radius: 12px;
  }
  .toggle::-webkit-details-marker { display: none; }
  .toggle:focus-visible { outline: 1.5px solid var(--accent); outline-offset: 2px; }
  .chev { opacity: 0.7; }
  .advanced[open] .chev { rotate: 180deg; }
  .inner { display: flex; flex-direction: column; gap: 22px; padding: 6px 0 12px; }
  .pairs { display: grid; grid-template-columns: minmax(0, 1fr); gap: 22px; }
  .item { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; min-width: 0; }
  .full { align-self: stretch; }
  .name { font-size: 13px; }
  small { font-size: 11.5px; line-height: 1.6; opacity: 0.72; }
  .switch-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .text { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  @container (min-width: 440px) {
    .pairs { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px 20px; }
  }
  @media (hover: hover) {
    .toggle:hover .chev { opacity: 1; }
  }
}
</style>
