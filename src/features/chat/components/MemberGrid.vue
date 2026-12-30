<script setup lang="ts">
// 群成員，一格一位：點頭像看資料，最後一格是添加成員。
import { useI18n } from '@/core/i18n'
import { callMember } from '@/core/prompt'
import { AvatarBlob, Icon } from '@/ui'
import type { Member } from '../types'

defineProps<{ members: Member[]; full: boolean }>()
defineEmits<{ pick: [id: string]; add: [] }>()
const { t } = useI18n()
</script>

<template>
  <div class="grid" role="group" :aria-label="t('chat.group.members')">
    <button v-for="m in members" :key="m.id" type="button" class="one" :data-member="m.id" :aria-label="t('chat.group.open', { name: callMember(m) })" @click="$emit('pick', m.id)">
      <span class="pic"><AvatarBlob :seed="m.seed" :asset-id="m.avatarId" :size="50" shape="round" :muted="m.muted" /><i v-if="m.muted" class="mute"><Icon name="mic-off" :size="12" :stroke-width="2.2" /></i></span>
      <span class="name">{{ callMember(m) }}</span>
    </button>
    <button v-if="!full" type="button" class="one" data-act="add" :aria-label="t('chat.group.add')" @click="$emit('add')"><span class="plus"><Icon name="plus" :size="22" /></span><span class="name">{{ t('common.add') }}</span></button>
  </div>
</template>

<style scoped>
@layer features {
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(62px, 1fr)); gap: 14px 6px; padding: 4px 0 16px; }
  .one { min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 7px; font-size: 12.5px; }
  .pic { position: relative; }
  .pic :deep([data-part='avatar']) { border: 0; box-shadow: none; }
  .mute { position: absolute; right: -4px; bottom: -4px; width: 21px; height: 21px; display: grid; place-items: center; border-radius: 50%; color: var(--pill-text); background: var(--pill-bg); }
  .plus { width: 50px; height: 50px; display: grid; place-items: center; color: var(--text-soft); border: 1.5px dashed var(--ghost-border); border-radius: 50%; }
  .name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .one:active { opacity: 0.7; }
}
</style>
