<script setup lang="ts">
// 切換看誰的日曆：自己或某個角色。之後角色變多也能放得下（可以橫向捲動）。
import { useI18n } from '@/core/i18n'
import { AvatarBlob } from '@/ui'
import type { Owner } from '../types'

const model = defineModel<string>({ required: true })
defineProps<{ owners: Owner[] }>()
const { t } = useI18n()
</script>

<template>
  <div role="group" :aria-label="t('calendar.month.switchOwner')" class="switch">
    <button
      v-for="o in owners" :key="o.id" type="button" class="opt" :aria-pressed="model === o.id"
      :data-state="model === o.id ? 'on' : 'off'" @click="model = o.id"
    >
      <AvatarBlob :seed="o.avatarSeed" :size="26" shape="round" />
      {{ o.kind === 'self' ? t('calendar.month.ownerSelf') : t('calendar.month.ownerChar', { name: o.name }) }}
    </button>
  </div>
</template>

<style scoped>
@layer features {
  .switch { display: flex; padding: 3px; border: 1px solid var(--glass-border); border-radius: 22px; background: var(--ghost-bg); overflow-x: auto; scrollbar-width: none; max-width: 62%; }
  .opt { flex: none; height: 34px; padding: 0 14px 0 4px; border-radius: 17px; font-size: 13px; display: flex; align-items: center; gap: 7px; }
  .opt[data-state='on'] { background: var(--pill-bg); color: var(--pill-text); text-shadow: none; font-weight: var(--weight-regular); }
}
</style>
