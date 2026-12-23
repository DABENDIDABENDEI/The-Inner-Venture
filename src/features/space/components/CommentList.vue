<script setup lang="ts">
// 全部留言。點一則就是回那個人；自己的可以刪掉。
import { useI18n } from '@/core/i18n'
import { timeText } from '../logic/time'
import type { SpaceComment } from '../types'
import Face from './Face.vue'
import WritingLine from './WritingLine.vue'

const props = defineProps<{ comments: SpaceComment[]; writing: string[]; now: number; target?: string }>()
const emit = defineEmits<{ reply: [c: SpaceComment]; remove: [id: string] }>()
const { t } = useI18n()
const toName = (c: SpaceComment): string | undefined => props.comments.find((x) => x.id === c.replyTo)?.who.name
</script>

<template>
  <TransitionGroup tag="ul" name="pop" class="comments">
    <li v-for="c in comments" :key="c.id" class="c" :data-author="c.author" :data-state="c.id === target ? 'on' : undefined">
      <Face :who="c.who" :by="c" :size="34" />
      <div class="c-body">
        <span class="c-head"><span class="c-name">{{ c.who.name }}</span><span v-if="toName(c)" class="c-to">{{ t('space.replyTo', { name: toName(c)! }) }}</span><span class="c-time">{{ timeText(c, now) }}</span></span>
        <span class="c-text">{{ c.text }}</span>
        <button v-if="c.author === 'me'" type="button" class="c-act" @click="emit('remove', c.id)">{{ t('space.menu.remove') }}</button>
        <button v-else type="button" class="c-act" :aria-label="t('space.replyTo', { name: c.who.name })" @click="emit('reply', c)">{{ t('space.reply') }}</button>
      </div>
    </li>
  </TransitionGroup>
  <WritingLine :names="writing" class="writing" />
</template>

<style scoped>
@layer features {
  .comments { display: flex; flex-direction: column; gap: 8px; }
  .c { display: flex; gap: 10px; align-items: flex-start; }
  .c-body { flex: 1; min-width: 0; display: grid; grid-template-columns: 1fr auto; gap: 2px 8px; padding: 8px 12px 6px; border: 1px solid var(--row-border); border-radius: 6px 18px 18px; background: var(--row-bg); }
  .c[data-author='him'] .c-body { border-color: rgb(var(--rose-soft-rgb) / 0.5); }
  .c[data-state='on'] .c-body { border-color: var(--accent); }
  .c-head { grid-column: 1 / -1; display: flex; align-items: baseline; gap: 6px; min-width: 0; }
  .c-name { font-size: 12.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .c[data-author='him'] .c-name { color: var(--accent); }
  .c[data-author='passer'] .c-name { color: rgb(var(--mint-rgb)); }
  .c-to { flex: none; max-width: 45%; font-size: 11.5px; opacity: 0.75; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .c-time { flex: none; margin-inline-start: auto; font-size: 11px; opacity: 0.75; }
  .c-text { font-size: 13.5px; line-height: 1.65; overflow-wrap: anywhere; padding-bottom: 4px; }
  .c-act { align-self: end; min-width: 40px; min-height: 30px; font-size: 12px; opacity: 0.75; }
  .c-act:hover { opacity: 1; }
  .writing { padding: 10px 4px 0 44px; }
  .pop-enter-active { transition: opacity 0.35s, transform 0.35s; }
  .pop-enter-from { opacity: 0; transform: translateY(8px); }
  @media (prefers-reduced-motion: reduce) { .pop-enter-active { transition: none; } }
}
</style>
