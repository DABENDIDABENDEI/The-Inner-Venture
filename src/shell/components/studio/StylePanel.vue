<script setup lang="ts">
// 全局樣式：所有 App 和組件的預設外觀；單獨自訂過的會優先。直接用和「自訂外觀」一樣的欄位。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import PanelHead from './PanelHead.vue'
import StyleFields from '../customize/StyleFields.vue'
import { globalStyle } from '../../customize/store'
import { baseStyle, type ItemStyle } from '../../customize/styleModel'

const { t } = useI18n()
const value = computed<ItemStyle>(() => ({ ...baseStyle('app'), ...globalStyle }))
function set(patch: Partial<ItemStyle>): void {
  Object.assign(globalStyle, patch)
}
function reset(): void {
  for (const k of Object.keys(globalStyle)) delete globalStyle[k as keyof ItemStyle]
}
</script>

<template>
  <PanelHead :title="t('shell.studio.tabs.style')" whisper="all icons" />
  <p class="note">{{ t('shell.studio.styleNote') }}</p>
  <StyleFields :value="value" hide-label @set="set" />
  <button type="button" class="reset" @click="reset">{{ t('shell.studio.styleReset') }}</button>
</template>

<style scoped>
@layer components {
  .note { font-size: 11.5px; line-height: 1.6; opacity: 0.8; }
  .reset { align-self: flex-start; height: 34px; padding: 0 14px; border: 1px dashed var(--ghost-border); border-radius: 17px; font-size: 12px; color: inherit; opacity: 0.85; }
}
</style>
