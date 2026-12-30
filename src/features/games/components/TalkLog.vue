<script setup lang="ts">
// 玩的時候說的話：貼著棋盤上緣往上排，最新的在最下面，可以往上捲。
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { ChatBubble, TypingDots } from '@/ui'
import type { TalkLine } from '../types'

const props = defineProps<{ lines: TalkLine[]; typing: boolean }>()
const { t } = useI18n()
const el = ref<HTMLElement>()
const size = computed(() => props.lines.length + Number(props.typing))
watch(size, async () => {
  await nextTick()
  el.value?.scrollTo({ top: el.value.scrollHeight })
}, { immediate: true, flush: 'post' })
</script>

<template>
  <div ref="el" class="talk" role="log" :aria-label="t('games.board.talk')" tabindex="0">
    <ChatBubble v-for="line in lines" :key="line.id" :role="line.from === 'me' ? 'user' : 'char'" :data-from="line.from" :data-mark="line.mark">{{ line.text }}</ChatBubble>
    <ChatBubble v-if="typing" role="char"><TypingDots :label="t('games.board.typing')" /></ChatBubble>
  </div>
</template>

<style scoped>
@layer features {
  .talk { min-height: 0; display: flex; flex-direction: column; gap: 6px; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; }
  .talk > :first-child { margin-top: auto; }
  .talk :deep([data-part=bubble]) { padding: 7px 13px; font-size: 14px; }
  .talk :deep([data-mark=ask] [data-part=bubble]) { border-color: var(--accent); }
}
</style>
