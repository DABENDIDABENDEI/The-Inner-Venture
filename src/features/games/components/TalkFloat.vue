<script setup lang="ts">
// 下棋時的聊天：平常收在畫面邊上，對方說話時探出來、亮紅點；點開看得到說過的每一句，也能回話。可以拖到別的地方。寬畫面直接攤開在旁邊。
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, ChatComposer, CountBadge, Icon, TypingDots, useEscape } from '@/ui'
import { useDock } from '../composables/useDock'
import type { TalkLine } from '../types'
import TalkLog from './TalkLog.vue'

const props = defineProps<{ lines: TalkLine[]; typing: boolean; name: string; seed: number; assetId?: string; /** 能不能回話；不能時只看得到以前說的。 */ canSay: boolean }>()
const emit = defineEmits<{ say: [text: string] }>()
const { t } = useI18n()
const el = ref<HTMLElement>()
const open = ref(false)
const draft = ref('')
useEscape(open)
const { place, style, moving, tapped, grab } = useDock(el, () => el.value?.parentElement?.querySelector('[data-part=me]'))

const theirs = computed(() => props.lines.filter((l) => l.from === 'them'))
const seen = ref(theirs.value.length)
const unread = computed(() => (open.value ? 0 : Math.max(0, theirs.value.length - seen.value)))
/** 剛說的那句先露出來幾秒。 */
const SHOW = 6000
const fresh = ref('')
let timer: ReturnType<typeof setTimeout> | undefined
watch([() => theirs.value.length, open], ([n, on], [before]) => {
  if (on || n < before) { seen.value = n; fresh.value = '' }
  if (on || n <= before) return
  fresh.value = theirs.value.at(-1)!.text
  clearTimeout(timer)
  timer = setTimeout(() => { fresh.value = '' }, SHOW)
})
onBeforeUnmount(() => clearTimeout(timer))
function submit(): void {
  const text = draft.value.trim()
  if (!text) return
  draft.value = ''
  emit('say', text)
}
</script>

<template>
  <div ref="el" class="float" data-part="talk-float" :data-open="open || undefined" :data-side="place.side" :data-half="place.y < 0.5 ? 'top' : 'bottom'" :data-moving="moving || undefined" :style="style">
    <div v-if="!open" class="dock" :data-awake="!!fresh || typing || unread > 0 || undefined">
      <button type="button" class="face" data-act="talk" data-gesture-lock :aria-label="t('games.talk.open', { name, n: unread })" v-bind="grab" @click="tapped(() => { open = true })()">
        <AvatarBlob :seed="seed" :asset-id="assetId" :size="46" shape="round" />
        <CountBadge class="dot" :count="unread" />
      </button>
      <p v-if="fresh || typing" class="peek" aria-live="polite"><TypingDots v-if="typing" :label="t('games.board.typing')" /><span v-else>{{ fresh }}</span></p>
    </div>
    <section class="panel" role="dialog" :aria-label="t('games.talk.title', { name })">
      <header>
        <span class="grip" data-gesture-lock v-bind="grab"><AvatarBlob :seed="seed" :asset-id="assetId" :size="28" shape="round" /><span class="name">{{ name }}</span></span>
        <button type="button" class="fold" data-act="fold" :aria-label="t('games.talk.fold')" @click="open = false"><Icon name="down" :size="20" /></button>
      </header>
      <p v-if="!lines.length && !typing" class="none">{{ t('games.talk.none') }}</p>
      <TalkLog v-else class="log" :lines="lines" :typing="typing" />
      <ChatComposer v-if="canSay" v-model="draft" class="say" :placeholder="t('games.board.say')" :send-label="t('games.board.send')" @send="submit" />
    </section>
  </div>
</template>

<style scoped>
@layer features {
  .float { position: absolute; inset: 0; z-index: 5; pointer-events: none; }
  .dock { position: absolute; top: clamp(26px, calc(var(--y) * 100%), calc(100% - 26px)); display: flex; align-items: center; gap: 8px; translate: var(--dx) calc(-50% + var(--dy)); }
  .float[data-side='right'] .dock { right: calc(-1 * var(--edge)); flex-direction: row-reverse; }
  .float[data-side='left'] .dock { left: calc(-1 * var(--edge)); }
  .face {
    position: relative; width: 52px; height: 52px; flex: none; display: grid; place-items: center; border-radius: 50%; pointer-events: auto; touch-action: none; cursor: grab;
    border: 1px solid var(--glass-border); background: var(--glass-solid); box-shadow: var(--glass-shadow); opacity: 0.85; transition: translate 0.25s ease, opacity 0.25s ease;
  }
  .float[data-side='right'] .face { translate: 42% 0; }
  .float[data-side='left'] .face { translate: -42% 0; }
  .float[data-side='right'] .dock[data-awake] .face, .float[data-side='right'] .face:focus-visible { translate: -8px 0; opacity: 1; }
  .float[data-side='left'] .dock[data-awake] .face, .float[data-side='left'] .face:focus-visible { translate: 8px 0; opacity: 1; }
  .float[data-moving] .face { opacity: 1; transition: none; }
  .dot { position: absolute; top: -4px; left: -4px; }
  /* 點得穿過去：可能蓋在棋盤上，不能擋住下棋。 */
  .peek {
    max-width: min(230px, 62cqw); max-height: 86px; overflow: hidden; margin: 0 8px; padding: 8px 13px; border-radius: 16px; font-size: 13.5px; line-height: 1.5; color: inherit;
    border: 1px solid var(--bubble-border); background: var(--glass-solid); box-shadow: var(--glass-shadow); overflow-wrap: anywhere;
  }
  .panel {
    position: absolute; width: min(300px, 92cqw); height: min(300px, 100%); display: none; flex-direction: column; gap: 6px; padding: 6px 10px 10px; pointer-events: auto;
    border: 1px solid var(--glass-border); border-radius: 22px; background: var(--glass-solid); box-shadow: var(--glass-shadow); translate: var(--dx) var(--dy);
  }
  .float[data-open] .panel { display: flex; }
  .float[data-side='right'] .panel { right: -6px; }
  .float[data-side='left'] .panel { left: -6px; }
  .float[data-half='top'] .panel { top: 0; }
  .float[data-half='bottom'] .panel { bottom: 0; }
  header { flex: none; display: flex; align-items: center; }
  .grip { flex: 1; min-width: 0; min-height: 44px; display: flex; align-items: center; gap: 9px; touch-action: none; cursor: grab; }
  .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14px; }
  .fold { width: 44px; height: 44px; margin-inline-end: -6px; flex: none; display: grid; place-items: center; color: inherit; }
  .log, .none { flex: 1; min-height: 0; }
  .none { display: grid; place-items: center; font-size: 13px; color: var(--text-soft); }
  .say { flex: none; }
  /* 橫放和電腦：攤開在棋盤左邊，不用收。 */
  @container phone (min-width: 640px) {
    .float { position: relative; inset: auto; min-height: 0; }
    .dock { display: none; }
    .float[data-side] .panel { position: static; width: 100%; height: 100%; display: flex; translate: none; }
    .fold { display: none; }
    .grip { touch-action: auto; cursor: auto; pointer-events: none; }
  }
}
</style>
