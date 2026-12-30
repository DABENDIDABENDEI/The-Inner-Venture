<script setup lang="ts">
// 聊天上方的小條：你們正在一起做的事（輪到你下、一起在聽、日記本在你這裡）。點了回到那裡，「×」收起，內容變了才再出現。
import { computed, onActivated, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { on } from '@/core/events'
import { featureRoute, type ChatLinkContext } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { togetherNow } from '@/core/links'
import { readSetting, writeSetting } from '@/core/storage'
import { Icon, type IconName } from '@/ui'

const props = defineProps<{ context: ChatLinkContext }>()
const { t } = useI18n()
const HIDDEN = 'chat.nowHidden'
/** 正在播的歌、剩下的時間會變，所以過一陣子重看一次。 */
const EVERY = 15_000
const items = shallowRef<Awaited<ReturnType<typeof togetherNow>>>([])
const hidden = ref(readSetting<Record<string, string>>(HIDDEN, {}))
const keyOf = (key: string): string => `${props.context.characterId}/${key}`
const shown = computed(() => items.value.filter((x) => hidden.value[keyOf(x.key)] !== (x.same ?? x.text)))
async function look(): Promise<void> {
  const { chatId } = props.context
  const found = await togetherNow(props.context)
  if (chatId === props.context.chatId) items.value = found
}
function hide(key: string, text: string): void {
  hidden.value = { ...hidden.value, [keyOf(key)]: text }
  writeSetting(HIDDEN, hidden.value)
}
let timer: ReturnType<typeof setInterval> | undefined
const offs = (['chat:changed', 'diary:changed', 'letters:changed', 'pomodoro:finished'] as const).map((name) => on(name, () => { void look() }))
onMounted(() => { timer = setInterval(look, EVERY) })
onActivated(look)
onUnmounted(() => { clearInterval(timer); offs.forEach((off) => off()) })
watch(() => [props.context.chatId, props.context.characterId], look, { immediate: true })
</script>

<template>
  <TransitionGroup v-if="shown.length" tag="div" name="now" class="now" data-part="now-bar" role="group" :aria-label="t('chat.now.title')">
    <span v-for="x in shown" :key="x.key" class="item" :data-now="x.key">
      <RouterLink :to="featureRoute(x.link.feature, x.link.screen, x.link.query)" class="go"><Icon :name="x.icon as IconName" :size="16" /><span class="text">{{ x.text }}</span></RouterLink>
      <button type="button" class="x" :aria-label="t('chat.now.hide')" @click="hide(x.key, x.same ?? x.text)"><Icon name="close" :size="13" /></button>
    </span>
  </TransitionGroup>
</template>

<style scoped>
@layer features {
  .now { position: sticky; top: -16px; z-index: 2; flex: none; display: flex; gap: 8px; margin: -10px -14px; padding: 10px 14px 18px; overflow-x: auto; scrollbar-width: none; }
  .now::-webkit-scrollbar { display: none; }
  .item { flex: 0 0 auto; max-width: 100%; display: flex; align-items: center; height: 36px; border-radius: 18px; background: linear-gradient(var(--face, transparent), var(--face, transparent)), var(--read-bg); color: var(--text); text-shadow: none; box-shadow: 0 3px 12px rgb(var(--shadow-rgb) / 0.14); }
  /* 深色時聊天背景和底色一樣黑，墊一層面板色才看得出邊。 */
  [data-theme='dark'] .item { --face: var(--panel-bg); }
  .item:first-child { margin-inline-start: auto; }
  .item:last-child { margin-inline-end: auto; }
  .go { min-width: 0; height: 100%; display: flex; align-items: center; gap: 7px; padding-inline-start: 13px; color: inherit; font-size: 12.5px; text-decoration: none; }
  .go :deep(svg) { flex: none; color: var(--accent); }
  .text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .x { flex: none; width: 34px; height: 100%; display: grid; place-items: center; color: var(--text-soft); }
  @media (prefers-reduced-motion: no-preference) {
    .now-enter-active, .now-leave-active { transition: opacity 200ms, translate 200ms; }
    .now-enter-from, .now-leave-to { opacity: 0; translate: 0 -8px; }
  }
}
</style>
