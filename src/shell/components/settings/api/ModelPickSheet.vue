<script setup lang="ts">
// 從清單勾選常用的模型，可以勾好幾個。中轉站的清單常常有幾百個，所以能搜尋。
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, EmptyState, GlassButton, Icon, TextField } from '@/ui'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ list: string[]; chosen: string[] }>()
const emit = defineEmits<{ save: [models: string[]] }>()
const { t } = useI18n()
const word = ref('')
const picked = ref<string[]>([])
watch(open, (on) => { if (on) { picked.value = [...props.chosen]; word.value = '' } }, { immediate: true })
/** 打開時就勾著的排前面；勾選時不重排，才不會跑掉。 */
const rows = computed(() => {
  const all = [...new Set([...props.chosen, ...props.list])]
  const words = word.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return all.filter((id) => words.every((w) => id.toLowerCase().includes(w)))
})
const toggle = (id: string): void => { picked.value = picked.value.includes(id) ? picked.value.filter((m) => m !== id) : [...picked.value, id] }
function save(): void {
  emit('save', picked.value)
  open.value = false
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('shell.api.pickModel')">
    <TextField v-model="word" class="search" :placeholder="t('shell.api.searchModel')" />
    <EmptyState v-if="!rows.length" :text="t('shell.api.noMatch')" />
    <div v-else class="list" role="group" :aria-label="t('shell.api.pickModel')">
      <button v-for="id in rows" :key="id" type="button" class="opt" role="checkbox" :aria-checked="picked.includes(id)" :data-state="picked.includes(id) ? 'on' : 'off'" @click="toggle(id)">
        <span class="box" aria-hidden="true"><Icon v-if="picked.includes(id)" name="check" :size="14" /></span>
        <span class="id">{{ id }}</span>
      </button>
    </div>
    <template #actions>
      <GlassButton block :disabled="!picked.length" @click="save">{{ t('shell.api.saveModels', { n: picked.length }) }}</GlassButton>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer components {
  .search { position: sticky; top: 0; z-index: 1; padding-bottom: 10px; background: inherit; }
  .list { display: flex; flex-direction: column; gap: 6px; padding-bottom: 8px; }
  .opt { min-height: 46px; padding: 8px 14px; display: flex; align-items: center; gap: 12px; text-align: left; color: inherit; border: 1px solid var(--ghost-border); border-radius: 15px; background: var(--ghost-bg); }
  .opt[data-state='on'] { border-color: var(--accent); }
  .box { flex: none; width: 20px; height: 20px; display: grid; place-items: center; border: 1.5px solid var(--ghost-border); border-radius: 6px; }
  .opt[data-state='on'] .box { border-color: transparent; background: var(--pill-bg); color: var(--pill-text); }
  .id { min-width: 0; font-size: 13.5px; line-height: 1.4; overflow-wrap: anywhere; }
}
</style>
