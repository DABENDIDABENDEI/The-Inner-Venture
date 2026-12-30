<script setup lang="ts">
// 把看到的東西帶去聊天問他。
import { useI18n } from '@/core/i18n'
import { isUsable } from '@/core/feature'
import { Icon } from '@/ui'
import { usePeek } from '../composables/usePeek'

const props = defineProps<{ title: string; note?: string; text: string }>()
const { ask, owner } = usePeek()
const { t } = useI18n()
</script>

<template>
  <button v-if="isUsable('chat')" type="button" class="ask" data-act="ask" @click="ask(props.title, props.note, props.text)"><Icon name="chat" :size="18" />{{ t('his-phone.ask.do', { name: owner?.name ?? '' }) }}</button>
</template>

<style scoped>
@layer features {
  .ask { min-width: 0; height: 40px; padding: 0 16px; display: inline-flex; align-items: center; gap: 7px; font-size: 14.5px; font-weight: 500; color: var(--his-accent); border-radius: 20px; background: color-mix(in srgb, var(--his-accent) 13%, transparent); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .ask svg { flex: none; }
  .ask:active { opacity: 0.7; }
}
</style>
