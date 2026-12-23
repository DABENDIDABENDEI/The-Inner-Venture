<script setup lang="ts">
// 進階 CSS：整個 App 都會套用。每次儲存保留上一版；安全模式可以暫時全部停用。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, ExpandEditor, Icon, ToggleSwitch, showToast, useDraft } from '@/ui'
import PanelHead from './PanelHead.vue'
import { restoreUserCss, safeMode, saveUserCss, userCss, userCssPrev } from '../../customize/store'

const { t } = useI18n()
const editing = ref(false)
const draft = ref('')
const { dirty, mark } = useDraft(() => draft.value)
const SAMPLE = computed(() => `/* ${t('shell.studio.cssSampleNote')} */\n[data-part="app-icon"] [data-part="item-box"] {\n  border-radius: 50%;\n}\n[data-part="dock"] { gap: 18px; }`)
function open(): void {
  draft.value = userCss.value || SAMPLE.value
  mark()
  editing.value = true
}
function save(): void {
  saveUserCss(draft.value)
  editing.value = false
  showToast(t('shell.studio.cssSaved'))
}
function restore(): void {
  restoreUserCss()
  showToast(t('shell.studio.cssRestored'))
}
</script>

<template>
  <PanelHead :title="t('shell.studio.tabs.css')" whisper="for the brave" />
  <pre class="code" data-part="code">{{ userCss || SAMPLE }}</pre>
  <div class="two">
    <button type="button" class="pill" @click="open">{{ t('shell.studio.openEditor') }}</button>
    <button type="button" class="ghost" :disabled="!userCssPrev && !userCss" @click="restore">{{ t('shell.studio.restorePrev') }}</button>
  </div>
  <div class="row"><span>{{ t('shell.studio.safeMode') }}</span><ToggleSwitch v-model="safeMode" :label="t('shell.studio.safeMode')" /></div>
  <div class="safe"><Icon name="shield" :size="18" /><span>{{ t('shell.studio.safeNote') }}</span></div>
  <BottomSheet v-model:open="editing" :title="t('shell.studio.tabs.css')" :dirty="dirty" @save="save">
    <div class="tools"><ExpandEditor v-model="draft" code :title="t('shell.studio.tabs.css')" /></div>
    <textarea v-model="draft" class="editor" spellcheck="false" :aria-label="t('shell.studio.tabs.css')" />
    <template #actions>
      <button type="button" class="pill save" @click="save">{{ t('common.save') }}</button>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer components {
  .code { margin: 0; padding: 14px; border-radius: 18px; background: var(--code-bg); border: 1px solid var(--ghost-border); color: var(--code-text); font-family: ui-monospace, 'SF Mono', Menlo, monospace; font-size: 11.5px; line-height: 1.6; white-space: pre-wrap; max-height: 160px; overflow: auto; text-shadow: none; }
  .two { display: flex; gap: 10px; }
  .pill, .ghost { flex: 1; height: 40px; border-radius: 20px; font-size: 12.5px; font-weight: var(--weight-regular); }
  .pill { background: var(--pill-bg); color: var(--pill-text); box-shadow: var(--pill-glow); text-shadow: none; }
  .ghost { border: 1px solid var(--ghost-border); background: var(--ghost-bg); color: inherit; }
  .ghost:disabled { opacity: 0.45; }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 12.5px; }
  .safe { display: flex; gap: 8px; padding: 10px 12px; border-radius: 14px; background: var(--accent-soft); font-size: 11px; line-height: 1.6; }
  .tools { display: flex; justify-content: flex-end; margin-bottom: 6px; }
  .editor { width: 100%; height: 260px; padding: 12px 14px; resize: none; border: 1px solid var(--ghost-border); border-radius: 18px; background: var(--code-bg); color: var(--code-text); font-family: ui-monospace, 'SF Mono', Menlo, monospace; font-size: 12px; line-height: 1.6; outline: none; }
  .save { width: 100%; margin-top: 12px; flex: none; }
}
</style>
