<script setup lang="ts">
// 聊天室最下面：上面一整條輸入框，下面一排按鈕（語音、圖片、拍照、回覆建議、表情、更多）。
// 回覆建議、表情和「＋」照 QQ，在按鈕下面展開，把訊息往上推，不蓋住聊天。
import { nextTick, ref } from 'vue'
import { prepareImage } from '@/core/assets'
import { useI18n } from '@/core/i18n'
import { Icon, showToast, useSendKey } from '@/ui'
import type { Recording } from '../composables/useRecorder'
import type { Sticker } from '../data/stickers'
import EmojiPanel from './EmojiPanel.vue'
import VoicePad from './VoicePad.vue'

export type Drawer = '' | 'voice' | 'ideas' | 'emoji' | 'plus'
const draft = defineModel<string>({ required: true })
/** 按鈕下面展開的是哪一個；空的就是收起來。 */
const drawer = defineModel<Drawer>('drawer', { default: '' })
/** hasIdeas：有想好的回覆，按鈕上放一個小點。 */
defineProps<{ writing: boolean; hasIdeas: boolean; hint: string }>()
const emit = defineEmits<{ send: []; stop: []; voice: [recording: Recording]; sticker: [sticker: Sticker]; image: [picked: { id: string; release: () => void }] }>()
const { t } = useI18n()
const onKey = useSendKey(() => emit('send'))
const field = ref<HTMLTextAreaElement>()
const album = ref<HTMLInputElement>()
const camera = ref<HTMLInputElement>()

/** 打開時收起鍵盤，兩個不會疊在一起。 */
function toggle(which: Drawer): void {
  drawer.value = drawer.value === which ? '' : which
  if (drawer.value) field.value?.blur()
}
async function upload(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try { emit('image', await prepareImage(file)) } catch { showToast(t('common.badImage'), 'error') }
}
/** 說的話放進輸入框，改好再傳。 */
function write(text: string): void {
  draft.value += text
  drawer.value = ''
  void nextTick(() => field.value?.focus())
}
/** 放在游標的位置，不把鍵盤叫出來。 */
function insert(e: string): void {
  const at = field.value?.selectionStart ?? draft.value.length
  const end = field.value?.selectionEnd ?? at
  draft.value = draft.value.slice(0, at) + e + draft.value.slice(end)
  void nextTick(() => field.value?.setSelectionRange(at + e.length, at + e.length))
}
defineExpose({ focus: () => field.value?.focus() })
</script>

<template>
  <form data-part="input" class="composer" @submit.prevent="emit('send')" @keydown.esc="drawer = ''">
    <div class="line">
      <textarea ref="field" v-model="draft" rows="1" :placeholder="hint" :aria-label="t('chat.placeholder')" @focus="drawer = ''" @keydown="onKey" />
      <button v-if="writing" type="button" class="stop" data-role="stop" :aria-label="t('chat.stop')" @click="emit('stop')"><Icon name="close" :size="18" /></button>
      <button v-if="draft.trim()" type="submit" class="send">{{ t('chat.send') }}</button>
    </div>
    <input ref="album" hidden type="file" accept="image/png,image/jpeg,image/webp" :aria-label="t('chat.sendImage')" @change="upload">
    <input ref="camera" hidden type="file" accept="image/*" capture="environment" :aria-label="t('chat.camera')" @change="upload">
    <div class="tools" role="toolbar" :aria-label="t('chat.tools')">
      <button type="button" data-tool="voice" :aria-label="t('chat.voice.title')" :aria-expanded="drawer === 'voice'" @click="toggle('voice')"><Icon name="mic" :size="26" /></button>
      <button type="button" :aria-label="t('chat.sendImage')" @click="album?.click()"><Icon name="image" :size="26" /></button>
      <button type="button" :aria-label="t('chat.camera')" @click="camera?.click()"><Icon name="camera" :size="26" /></button>
      <button type="button" :aria-label="t('chat.ideas.title')" :aria-expanded="drawer === 'ideas'" :data-dot="hasIdeas || undefined" @click="toggle('ideas')"><Icon name="chat-spark" :size="26" /></button>
      <button type="button" :aria-label="t('chat.emoji')" :aria-expanded="drawer === 'emoji'" @click="toggle('emoji')"><Icon name="smile" :size="26" /></button>
      <button type="button" class="more" :aria-label="t('chat.plus')" :aria-expanded="drawer === 'plus'" @click="toggle('plus')"><Icon name="plus-circle" :size="26" /></button>
    </div>
    <Transition name="drawer">
      <div v-if="drawer" class="drawer" :data-kind="drawer">
        <EmojiPanel v-if="drawer === 'emoji'" @pick="insert" @send="emit('sticker', $event)" />
        <VoicePad v-else-if="drawer === 'voice'" @send="emit('voice', $event)" @write="write" />
        <slot v-else :name="drawer" />
      </div>
    </Transition>
  </form>
</template>

<style scoped>
@layer features {
  .line { display: flex; align-items: flex-end; gap: 6px; padding: 1px 2px; border: 1px solid var(--room-line, var(--ghost-border)); border-radius: 18px; background: var(--room-field, var(--ghost-bg)); }
  .line:focus-within { border-color: var(--accent); }
  textarea { flex: 1; min-width: 0; min-height: 32px; max-height: 120px; field-sizing: content; padding: 4px 12px; border: 0; outline: none; background: none; resize: none; font-size: 16px; line-height: 24px; }
  .screen .line textarea:focus-visible { outline: none; }
  .stop, .send { flex: none; height: 32px; border-radius: 16px; }
  .stop { width: 32px; display: grid; place-items: center; border: 1px solid var(--ghost-border); }
  .send { padding: 0 16px; background: var(--pill-bg); color: var(--pill-text); font-size: 14px; }
  .tools { display: flex; justify-content: space-between; padding: 2px 0 0; }
  @container phone (min-width: 700px) { .tools { justify-content: flex-start; gap: 14px; } }
  @container phone (max-width: 330px) { .tools button { width: 42px; } }
  /* 看起來矮，手指按得到的範圍還是 44px 高。 */
  .tools button::after { content: ''; position: absolute; inset: -2px 0 -4px; }
  .tools button { position: relative; width: 48px; height: 38px; display: grid; place-items: center; border-radius: 14px; }
  .tools button:disabled { opacity: 0.4; }
  .tools button[aria-expanded='true'] { color: var(--accent); }
  .tools button:enabled:hover { background: var(--hairline); }
  .tools button[data-dot]::before { content: ''; position: absolute; top: 5px; right: 8px; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); }
  .more :deep(svg) { transition: transform 0.2s; }
  .more[aria-expanded='true'] :deep(svg) { transform: rotate(45deg); }
  /* 底色和聊天背景一樣，往左右和下面鋪滿，和上面的按鈕分開。 */
  .drawer {
    --under: var(--room-bg, var(--pack-paper, var(--bar-bg))); height: min(204px, 38vh); margin-top: 4px; overflow: hidden; background: var(--under);
    box-shadow: 0 0 0 100vmax var(--under); clip-path: inset(0 -100vmax calc(var(--foot) * -1));
  }
  .drawer[data-kind='ideas'], .drawer[data-kind='emoji'] { height: min(252px, 42vh); }
  @container phone (min-width: 600px) { .drawer[data-kind='plus'] { height: 112px; } }
  .drawer-enter-active, .drawer-leave-active { transition: height 0.2s ease-out, margin-top 0.2s ease-out; }
  .drawer.drawer-enter-from, .drawer.drawer-leave-to { height: 0; margin-top: 0; }
  @media (prefers-reduced-motion: reduce) { .more :deep(svg), .drawer-enter-active, .drawer-leave-active { transition: none; } }
}
</style>
