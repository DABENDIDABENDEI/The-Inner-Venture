<script setup lang="ts">
// 一格一款：氣泡、頭像框或背景。背景最後一格是自己的圖。
import { computed, ref } from 'vue'
import { prepareImage } from '@/core/assets'
import { useI18n } from '@/core/i18n'
import { ChatBubble, Icon, showToast } from '@/ui'
import { BACKDROPS, BUBBLES, FRAMES, PHOTO, type ChatLook, type Side } from '../looks'
import ChatRow, { type Face } from './ChatRow.vue'

export type Kind = 'bubble' | 'frame' | 'backdrop'
const look = defineModel<ChatLook>({ required: true })
const props = defineProps<{ kind: Kind; side: Side; face?: Face }>()
const emit = defineEmits<{ photo: [picked: { id: string; release: () => void }] }>()
const { t } = useI18n()
const file = ref<HTMLInputElement>()
const ids = computed(() => ({ bubble: BUBBLES, frame: FRAMES, backdrop: BACKDROPS })[props.kind])
const current = computed(() => (props.kind === 'backdrop' ? look.value.backdrop : look.value[props.kind][props.side]))
/** 格子裡的頭像大小固定，不跟著字體變。 */
const sampleOf = (id: string): ChatLook => ({ ...look.value, size: 2, frame: { me: id, him: id } })

function pick(id: string): void {
  const { kind, side } = props
  look.value = kind === 'backdrop' ? { ...look.value, backdrop: id } : { ...look.value, [kind]: { ...look.value[kind], [side]: id } }
}
async function upload(): Promise<void> {
  const picked = file.value?.files?.[0]
  if (!picked) return
  file.value!.value = ''
  try { emit('photo', await prepareImage(picked, 1600)) } catch { showToast(t('common.badImage'), 'error') }
}
</script>

<template>
  <div class="grid" role="radiogroup" :aria-label="t(`chat.look.tabs.${kind}`)" :data-kind="kind">
    <button v-for="id in ids" :key="id" type="button" role="radio" class="cell" :aria-checked="current === id" :data-choice="id" @click="pick(id)">
      <span class="show">
        <span v-if="kind === 'bubble'" class="mini" :data-bubble="id" :data-side="side"><ChatBubble :role="side === 'me' ? 'user' : 'char'">{{ t('chat.look.hi') }}</ChatBubble></span>
        <ChatRow v-else-if="kind === 'frame'" class="one" :side="side" :look="sampleOf(id)" :face="face" />
        <span v-else class="swatch" data-part="chat-backdrop" :data-state="id" />
      </span>
      <span class="name">{{ t(`chat.look.${kind}s.${id}`) }}</span>
    </button>
    <template v-if="kind === 'backdrop'">
      <button v-if="look.photoId" type="button" role="radio" class="cell" :aria-checked="current === PHOTO" :data-choice="PHOTO" @click="pick(PHOTO)">
        <span class="show"><span class="swatch blank"><Icon name="image" /></span></span><span class="name">{{ t('chat.look.photo') }}</span>
      </button>
      <button type="button" class="cell" data-act="upload" @click="file?.click()">
        <span class="show"><span class="swatch blank"><Icon name="plus" /></span></span><span class="name">{{ t(look.photoId ? 'chat.look.swap' : 'chat.look.upload') }}</span>
      </button>
      <input ref="file" hidden type="file" accept="image/png,image/jpeg,image/webp" :aria-label="t('chat.look.upload')" @change="upload">
    </template>
  </div>
</template>

<style scoped>
@layer features {
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(76px, 1fr)); gap: 8px; }
  .cell { min-width: 0; padding: 4px 2px 8px; border: 1.5px solid transparent; border-radius: 16px; display: flex; flex-direction: column; align-items: center; gap: 2px; }
  .cell[aria-checked='true'] { border-color: var(--accent); }
  .cell[aria-checked='true'] .name { color: var(--accent); }
  .cell:hover { background: var(--hairline); }
  .show { width: 100%; height: 68px; display: grid; place-items: center; }
  .name { font-size: 13px; line-height: 1.3; }
  .mini :deep(.wrap) { max-width: none; white-space: nowrap; }
  .mini :deep([data-part='bubble']) { position: relative; padding: 6px 13px; font-size: 14px; line-height: 1.5; margin-top: 8px; --far-left: 8px; --far-right: auto; }
  .one { --chat-face: 42px; pointer-events: none; }
  .one :deep(.say) { display: none; }
  .swatch { position: relative; overflow: hidden; width: 48px; height: 60px; border-radius: 12px; border: 1px solid var(--hairline); }
  .swatch.swatch[data-state='wallpaper'] { background: var(--wallpaper); }
  .blank { display: grid; place-items: center; border-style: dashed; border-color: var(--ghost-border); }
}
</style>
