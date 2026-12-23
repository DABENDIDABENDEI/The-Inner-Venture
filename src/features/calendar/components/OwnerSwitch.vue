<script setup lang="ts">
// 切換看誰的日曆：自己或一位角色。已經在看他的時，再點一下換另一位。
import { useI18n } from '@/core/i18n'
import { AvatarBlob, Icon } from '@/ui'
import type { Owner } from '../types'

const model = defineModel<string>({ required: true })
defineProps<{ owners: Owner[] }>()
const emit = defineEmits<{ pick: [] }>()
const { t } = useI18n()
const canChange = (o: Owner): boolean => o.kind === 'char' && model.value === o.id
function tap(o: Owner): void {
  if (canChange(o)) emit('pick')
  model.value = o.id
}
</script>

<template>
  <div role="group" :aria-label="t('calendar.month.switchOwner')" class="switch">
    <button
      v-for="o in owners" :key="o.id" type="button" class="opt" :aria-pressed="model === o.id"
      :data-state="model === o.id ? 'on' : 'off'" :data-owner="o.kind"
      :aria-label="canChange(o) ? t('calendar.month.changeFrom', { name: o.name }) : undefined" :aria-haspopup="canChange(o) ? 'dialog' : undefined" @click="tap(o)"
    >
      <AvatarBlob :seed="o.avatarSeed" :asset-id="o.avatarId" :size="22" shape="round" />
      <span class="name">
        {{ o.kind === 'self' ? t('calendar.month.ownerSelf') : t('calendar.month.ownerChar', { name: o.name }) }}</span>
      <Icon v-if="canChange(o)" name="down" :size="14" />
    </button>
  </div>
</template>

<style scoped>
@layer features {
  .switch {
    flex: 0 1 auto; min-width: 0; display: flex; gap: 2px; padding: 2px; border: 1px solid var(--glass-border); border-radius: 18px;
    background: var(--ghost-bg); overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain;
  }
  .switch::-webkit-scrollbar { display: none; }
  .opt { flex: none; height: 30px; padding: 0 10px 0 4px; border-radius: 15px; font-size: 12.5px; display: flex; align-items: center; gap: 5px; white-space: nowrap; }
  .name { max-width: 6em; overflow: hidden; text-overflow: ellipsis; }
  .opt[data-state='on'] { background: var(--pill-bg); color: var(--pill-text); text-shadow: none; font-weight: var(--weight-regular); }
}
</style>
