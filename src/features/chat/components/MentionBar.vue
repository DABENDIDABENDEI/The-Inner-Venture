<script setup lang="ts">
// 打「@」時出現在輸入框上面的一排成員。
import { useI18n } from '@/core/i18n'
import { callMember } from '@/core/prompt'
import { AvatarBlob, Icon } from '@/ui'
import type { Member } from '../types'

defineProps<{ members: Member[]; everyone: boolean }>()
defineEmits<{ pick: [name: string] }>()
const { t } = useI18n()
</script>

<template>
  <div class="mentions" role="listbox" :aria-label="t('chat.group.mention')">
    <button v-if="everyone" type="button" role="option" aria-selected="false" data-mention="all" @click="$emit('pick', t('chat.group.all'))"><span class="all"><Icon name="users" :size="17" /></span>{{ t('chat.group.all') }}</button>
    <button v-for="m in members" :key="m.id" type="button" role="option" aria-selected="false" :data-mention="m.id" @click="$emit('pick', callMember(m))"><AvatarBlob :seed="m.seed" :asset-id="m.avatarId" :size="26" shape="round" />{{ callMember(m) }}</button>
  </div>
</template>

<style scoped>
@layer features {
  .mentions { display: flex; gap: 8px; margin: -2px -14px 6px; padding: 0 14px; overflow-x: auto; scrollbar-width: none; }
  .mentions::-webkit-scrollbar { display: none; }
  button { flex: none; min-height: 40px; max-width: 60%; padding: 0 14px 0 7px; display: flex; align-items: center; gap: 8px; font-size: 14px; white-space: nowrap; color: inherit; border: 1px solid var(--hairline); border-radius: 20px; background: var(--row-bg); }
  button :deep([data-part='avatar']) { border: 0; box-shadow: none; }
  .all { width: 26px; height: 26px; display: grid; place-items: center; border-radius: 50%; background: var(--accent-soft); }
}
</style>
