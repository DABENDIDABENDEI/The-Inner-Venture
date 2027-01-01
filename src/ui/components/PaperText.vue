<script setup lang="ts">
// 紙上的字：劃掉的、畫重點的，和別人寫在旁邊的。旁邊的字用寫的那個人的筆跡和墨水。
import { computed } from 'vue'
import { inkOn, penOf, splitPage, type Paper, type SideNote } from '@/core/paper'
import { useHand } from '../composables/useHand'

const props = defineProps<{ text: string; paper: Paper; notes?: SideNote[] }>()
const page = computed(() => splitPage(props.text, props.notes))
const byId = computed(() => new Map((props.notes ?? []).map((n) => [n.id, n])))
const style = (by = ''): Record<string, string> => ({ '--by': `var(--ink-${inkOn(props.paper, penOf(by).ink)})`, '--hand': `var(--hand-${penOf(by).hand})` })
const ink = useHand(() => (props.notes ?? []).map((n) => [penOf(n.by).hand, n.text]))
</script>

<template>
  <div class="words">
    <div v-for="(p, i) in page.paragraphs" :key="i" class="para">
      <p><template v-for="(x, k) in p.pieces" :key="k"><span v-if="x.kind === 'text'">{{ x.text }}</span><s v-else-if="x.kind === 'strike'">{{ x.text }}</s><mark v-else-if="x.kind === 'mark'">{{ x.text }}</mark><span v-else class="quote" :style="style(byId.get(x.note ?? '')?.by)">{{ x.text }}</span></template></p>
      <p v-for="n in p.notes" :key="n.id" class="side" :data-ink="ink" :data-by="n.by" :style="style(n.by)">{{ n.text }}</p>
    </div>
    <p v-for="n in page.rest" :key="n.id" class="side" :data-ink="ink" :data-by="n.by" :style="style(n.by)">{{ n.text }}</p>
  </div>
</template>

<style scoped>
@layer components {
  p { margin: 0; }
  .para > p:first-child { text-indent: 2em; }
  s { text-decoration-thickness: 1.5px; opacity: 0.62; }
  mark { color: inherit; background: linear-gradient(transparent 52%, var(--tape-yellow) 52% 92%, transparent 0); }
  .quote { text-decoration: underline wavy var(--by) 1px; text-underline-offset: 6px; }
  .side { position: relative; margin: 0 0 0 26px; padding-left: 14px; color: var(--by); font-family: var(--hand); font-size: 0.86em; rotate: -0.6deg; }
  .side::before { content: ''; position: absolute; left: -4px; top: 0; width: 12px; height: calc(var(--line) * 0.44); border: solid var(--by); border-width: 0 0 1.5px 1.5px; border-bottom-left-radius: 8px; opacity: 0.75; }
}
</style>
