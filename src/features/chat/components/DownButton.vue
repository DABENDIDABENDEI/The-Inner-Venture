<script setup lang="ts">
// 往上翻了很多時，回到最新的一則。翻的時候來了新訊息就寫有幾則。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'

const props = defineProps<{ count: number }>()
defineEmits<{ down: [] }>()
const { t } = useI18n()
const before = props.count
const fresh = computed(() => Math.max(0, props.count - before))
</script>

<template>
  <button type="button" class="down" data-role="latest" :aria-label="fresh ? t('chat.fresh', { n: fresh }) : t('chat.latest')" @click.stop="$emit('down')"><span v-if="fresh">{{ t('chat.fresh', { n: fresh }) }}</span><Icon name="down" :size="20" /></button>
</template>

<style scoped>
@layer features {
  /* 黏在訊息列的右下角，不佔高度（18px 是訊息之間的距離）。 */
  .down { position: sticky; bottom: 14px; align-self: flex-end; flex: none; margin-top: calc(-42px - 18px); z-index: 2; min-width: 42px; height: 42px; padding: 0 10px; display: flex; align-items: center; justify-content: center; gap: 4px; border: 1px solid var(--hairline); border-radius: 21px; background: var(--bar-bg); color: var(--text); box-shadow: 0 3px 12px rgb(var(--shadow-rgb) / 0.16); font-size: 13px; }
  .down span { padding-inline-start: 4px; color: var(--accent); }
}
</style>
