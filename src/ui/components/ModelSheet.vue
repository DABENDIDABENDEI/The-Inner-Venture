<script setup lang="ts">
// 換模型：每一組 API 配置和裡面存的模型都列出來，點了就用那一個。設定頁和聊天共用。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { activeProfile, profiles, setActiveProfile, setModel } from '@/core/ai'
import { showToast } from '../toast'
import BottomSheet from './BottomSheet.vue'
import Icon from './Icon.vue'

const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ pick: [] }>()
const { t } = useI18n()
const groups = computed(() => profiles.map((p) => ({ id: p.id, name: p.name || t('common.model.untitled'), models: p.models?.length ? p.models : [p.model] })))
const isNow = (id: string, model: string): boolean => activeProfile.value?.id === id && activeProfile.value.model === model
function pick(id: string, model: string): void {
  const same = isNow(id, model)
  setActiveProfile(id)
  if (model) setModel(id, model)
  open.value = false
  if (!same) showToast(t('common.model.switched', { name: model || t('common.model.none') }))
  emit('pick')
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('common.model.title')">
    <section v-for="g in groups" :key="g.id" class="group">
      <h3>{{ g.name }}</h3>
      <div class="list" role="radiogroup" :aria-label="g.name">
        <button v-for="m in g.models" :key="m" type="button" role="radio" class="opt" :aria-checked="isNow(g.id, m)" :data-model="m" @click="pick(g.id, m)">
          <span class="id">{{ m || t('common.model.none') }}</span><Icon v-if="isNow(g.id, m)" name="check" :size="18" />
        </button>
      </div>
    </section>
    <RouterLink class="more" to="/settings/api" @click="open = false">{{ t('common.model.manage') }}<Icon name="forward" :size="15" /></RouterLink>
  </BottomSheet>
</template>

<style scoped>
@layer components {
  .group + .group { margin-top: 16px; }
  h3 { margin: 0 4px 8px; font-size: 12.5px; font-weight: var(--weight-regular); color: var(--text-soft); }
  .list { display: flex; flex-direction: column; gap: 6px; }
  .opt { min-height: 48px; padding: 8px 14px; display: flex; align-items: center; gap: 10px; text-align: left; color: inherit; border: 1px solid var(--ghost-border); border-radius: 16px; background: var(--ghost-bg); }
  .opt[aria-checked='true'] { border-color: var(--accent); }
  .id { flex: 1; min-width: 0; font-size: 14px; line-height: 1.4; overflow-wrap: anywhere; }
  .more { min-height: 48px; margin-top: 8px; display: flex; align-items: center; justify-content: center; gap: 4px; font-size: 13.5px; color: inherit; text-decoration: none; }
}
</style>
