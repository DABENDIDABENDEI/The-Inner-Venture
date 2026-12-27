<script setup lang="ts">
// 聊天室最下面：上面一整條輸入框，下面一排按鈕（圖片、拍照、讓他先說、表情、更多）。
import { nextTick, ref } from 'vue'
import { prepareImage } from '@/core/assets'
import { useI18n } from '@/core/i18n'
import { Icon, showToast, useSendKey } from '@/ui'
import EmojiPanel from './EmojiPanel.vue'

const draft = defineModel<string>({ required: true })
defineProps<{ writing: boolean }>()
const emit = defineEmits<{ send: []; stop: []; speak: []; plus: []; image: [picked: { id: string; release: () => void }] }>()
const { t } = useI18n()
const onKey = useSendKey(() => emit('send'))
const field = ref<HTMLTextAreaElement>()
const album = ref<HTMLInputElement>()
const camera = ref<HTMLInputElement>()
const emoji = ref(false)

async function upload(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try { emit('image', await prepareImage(file)) } catch { showToast(t('common.badImage'), 'error') }
}
/** 放在游標的位置，不把鍵盤叫出來。 */
function insert(e: string): void {
  const at = field.value?.selectionStart ?? draft.value.length
  const end = field.value?.selectionEnd ?? at
  draft.value = draft.value.slice(0, at) + e + draft.value.slice(end)
  void nextTick(() => field.value?.setSelectionRange(at + e.length, at + e.length))
}
</script>

<template>
  <form data-part="input" class="composer" @submit.prevent="emit('send')">
    <div class="line">
      <textarea ref="field" v-model="draft" rows="1" :placeholder="t('chat.placeholder')" :aria-label="t('chat.placeholder')" @focus="emoji = false" @keydown="onKey" />
      <button v-if="writing" type="button" class="stop" data-role="stop" :aria-label="t('chat.stop')" @click="emit('stop')"><Icon name="close" :size="18" /></button>
      <button v-if="draft.trim()" type="submit" class="send">{{ t('chat.send') }}</button>
    </div>
    <input ref="album" hidden type="file" accept="image/png,image/jpeg,image/webp" :aria-label="t('chat.sendImage')" @change="upload">
    <input ref="camera" hidden type="file" accept="image/*" capture="environment" :aria-label="t('chat.camera')" @change="upload">
    <div class="tools" role="toolbar" :aria-label="t('chat.tools')">
      <button type="button" :aria-label="t('chat.sendImage')" @click="album?.click()"><Icon name="image" :size="26" /></button>
      <button type="button" :aria-label="t('chat.camera')" @click="camera?.click()"><Icon name="camera" :size="26" /></button>
      <button type="button" :aria-label="t('chat.letHim')" :disabled="writing" @click="emit('speak')"><Icon name="chat-spark" :size="26" /></button>
      <button type="button" :aria-label="t('chat.emoji')" :aria-expanded="emoji" @click="emoji = !emoji"><Icon name="smile" :size="26" /></button>
      <button type="button" :aria-label="t('chat.plus')" @click="emit('plus')"><Icon name="plus" :size="26" /></button>
    </div>
    <EmojiPanel v-if="emoji" @pick="insert" />
  </form>
</template>

<style scoped>
@layer features {
  .line { display: flex; align-items: flex-end; gap: 6px; padding: 3px 4px; border: 1px solid var(--room-line, var(--ghost-border)); border-radius: 22px; background: var(--room-field, var(--ghost-bg)); }
  .line:focus-within { border-color: var(--accent); }
  textarea { flex: 1; min-width: 0; min-height: 36px; max-height: 120px; field-sizing: content; padding: 6px 12px; border: 0; outline: none; background: none; resize: none; font-size: 16px; line-height: 24px; }
  .screen .line textarea:focus-visible { outline: none; }
  .stop, .send { flex: none; height: 36px; border-radius: 18px; }
  .stop { width: 36px; display: grid; place-items: center; border: 1px solid var(--ghost-border); }
  .send { padding: 0 16px; background: var(--pill-bg); color: var(--pill-text); font-size: 14px; }
  .tools { display: flex; justify-content: space-between; padding: 4px 0 0; }
  @container phone (min-width: 700px) { .tools { justify-content: flex-start; gap: 14px; } }
  .tools button { width: 48px; height: 44px; display: grid; place-items: center; border-radius: 14px; }
  .tools button:disabled { opacity: 0.4; }
  .tools button[aria-expanded='true'] { color: var(--accent); }
  .tools button:enabled:hover { background: var(--hairline); }
}
</style>
