<script setup lang="ts">
// 從底部滑上來的單選清單（API 配置、模型、提示詞組……）。選了就關掉。
import BottomSheet from './BottomSheet.vue'
import Icon from './Icon.vue'

export interface Choice { id: string; label: string; sub?: string }
const open = defineModel<boolean>('open', { required: true })
const value = defineModel<string>({ required: true })
defineProps<{ title: string; options: Choice[]; hint?: string }>()

function pick(id: string): void {
  value.value = id
  open.value = false
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="title">
    <div class="list" role="radiogroup" :aria-label="title">
      <button
        v-for="o in options" :key="o.id" type="button" role="radio" class="opt" :aria-checked="value === o.id"
        :data-state="value === o.id ? 'on' : 'off'" @click="pick(o.id)"
      >
        <span class="text"><span class="label">{{ o.label }}</span><span v-if="o.sub" class="sub">{{ o.sub }}</span></span>
        <Icon v-if="value === o.id" name="check" :size="18" />
      </button>
    </div>
    <p v-if="hint" class="hint">{{ hint }}</p>
  </BottomSheet>
</template>

<style scoped>
@layer components {
  .list { display: flex; flex-direction: column; gap: 6px; padding-bottom: 4px; }
  .opt {
    min-height: 48px; padding: 8px 14px; border-radius: 16px; display: flex; align-items: center; gap: 10px; text-align: left; color: inherit;
    border: 1px solid var(--ghost-border); background: var(--ghost-bg);
  }
  .opt[data-state='on'] { border-color: var(--glass-border); background: var(--pill-bg); color: var(--pill-text); }
  .opt:hover { border-color: var(--accent); }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .label { font-size: 14px; }
  .hint { padding: 12px 4px 0; font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .sub { font-size: 11.5px; opacity: 0.75; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
}
</style>
