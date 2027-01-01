<script setup lang="ts">
// 一張紙：底色、橫線或方格、紙膠帶，字用寫的人的筆跡。寫在上面的一行高是 --line，才會對齊橫線。
import { useTemplateRef } from 'vue'
import { inkOn, type Pen, type Sheet } from '@/core/paper'
import { useHandIn } from '../composables/useHand'

const props = defineProps<{ sheet: Sheet; pen: Pen; flat?: boolean }>()
const ink = useHandIn(useTemplateRef<HTMLElement>('page'), () => props.pen.hand)
</script>

<template>
  <div ref="page" class="sheet" data-part="paper" :data-ink="ink" :data-paper="sheet.paper" :data-flat="flat || undefined" :style="{ fontFamily: `var(--hand-${pen.hand})`, color: `var(--ink-${inkOn(sheet.paper, pen.ink)})` }" :data-hand="pen.hand">
    <i v-if="sheet.tape !== 'none'" class="tape" :style="{ background: `var(--tape-${sheet.tape})` }" aria-hidden="true" />
    <slot />
  </div>
</template>

<style scoped>
@layer components {
  .sheet {
    --line: 34px; position: relative; padding: 30px 24px 34px; font-size: 18px; line-height: var(--line); letter-spacing: 0.3px; text-shadow: none; overflow-wrap: anywhere;
    background: var(--sheet-plain); border-radius: 4px; box-shadow: 0 1px 2px rgb(var(--sheet-shade-rgb) / 0.16), 0 10px 22px -14px rgb(var(--sheet-shade-rgb) / 0.4);
  }
  .sheet[data-flat] { box-shadow: none; border-radius: 0; }
  .sheet[data-hand='round'] { font-size: 16.5px; }
  .sheet[data-hand='loose'] { font-size: 19px; letter-spacing: 0; }
  [data-paper='lined'] { background: linear-gradient(var(--sheet-margin) 0 100%) 14px 0 / 1px 100% no-repeat, linear-gradient(transparent calc(100% - 1px), var(--sheet-rule) 0) 0 25px / 100% var(--line), var(--sheet-lined); }
  [data-paper='grid'] { background: linear-gradient(var(--sheet-rule) 1px, transparent 0) 0 30px / 100% 17px, linear-gradient(90deg, var(--sheet-rule) 1px, transparent 0) 7px 0 / 17px 100%, var(--sheet-grid); }
  [data-paper='dot'] { background: radial-gradient(circle, var(--sheet-rule) 1.3px, transparent 1.6px) 7px 21px / 17px 17px, var(--sheet-dot); }
  [data-paper='kraft'] { background: repeating-linear-gradient(94deg, rgb(var(--sheet-shade-rgb) / 0.05) 0 1px, transparent 1px 5px), var(--sheet-kraft); }
  [data-paper='aged'] { background: radial-gradient(ellipse at 50% 40%, transparent 55%, rgb(var(--sheet-shade-rgb) / 0.16)), radial-gradient(circle at 82% 88%, rgb(var(--sheet-shade-rgb) / 0.09) 0 40px, transparent 60px), var(--sheet-aged); }
  [data-paper='night'] { background: var(--sheet-night); }
  .tape { position: absolute; z-index: 1; top: -9px; left: 50%; width: 92px; height: 24px; translate: -50% 0; rotate: -2.5deg; clip-path: polygon(0 0, 2% 20%, 0 40%, 2% 60%, 0 80%, 2% 100%, 98% 100%, 100% 80%, 98% 60%, 100% 40%, 98% 20%, 100% 0); }
}
</style>
