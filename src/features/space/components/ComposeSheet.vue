<script setup lang="ts">
// 發動態：以誰的身分、寫字、挑最多三張照片（先用漸層代替）、叫誰來看、發佈。
import { ref, shallowRef, watch } from 'vue'
import { companionFor, listCharacters, type CharacterSummary } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { readSetting, writeSetting } from '@/core/storage'
import { AvatarBlob, BottomSheet, GlassButton, TextField } from '@/ui'
import SpacePhoto from './SpacePhoto.vue'
import type { SpaceProfile } from '../types'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ me?: SpaceProfile['me'] }>()
const emit = defineEmits<{ publish: [text: string, photos: number[], asks: string[]]; switch: [] }>()
const { t } = useI18n()
const text = ref('')
const photos = ref<number[]>([])
const MAX = 3
const cards = shallowRef<CharacterSummary[]>([])
const asks = ref<string[]>([])
/** 上次叫了誰就先選誰；第一次先選最近聊天的那位。 */
watch(open, async (on) => {
  if (!on) return
  cards.value = await listCharacters().catch(() => [])
  const saved = readSetting<string[] | undefined>('space.asks', undefined) ?? [(await companionFor('space'))?.id]
  asks.value = cards.value.map((c) => c.id).filter((id) => saved.includes(id))
})
function ask(id: string): void {
  asks.value = asks.value.includes(id) ? asks.value.filter((x) => x !== id) : [...asks.value, id]
}

function toggle(tone: number): void {
  const i = photos.value.indexOf(tone)
  if (i >= 0) photos.value.splice(i, 1)
  else if (photos.value.length < MAX) photos.value.push(tone)
}
function submit(): void {
  if (!text.value.trim()) return
  writeSetting('space.asks', asks.value)
  emit('publish', text.value.trim(), [...photos.value], [...asks.value])
  clear()
}
function clear(): void {
  text.value = ''
  photos.value = []
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('space.compose')" :dirty="!!text.trim() || photos.length > 0" :save-text="t('space.publish')" @save="submit" @discard="clear">
    <div class="form">
      <button v-if="me" type="button" class="as" data-role="me" @click="emit('switch')"><AvatarBlob :seed="me.seed" :size="26" shape="round" />{{ t('space.postAs', { name: me.name }) }}</button>
      <TextField v-model="text" multiline :rows="4" :label="t('space.compose')" :placeholder="t('space.placeholder')" />
      <span class="pick-label">{{ t('space.pickPhotos', { n: MAX }) }}</span>
      <div class="pick">
        <button v-for="tone in 6" :key="tone" type="button" class="opt" :aria-pressed="photos.includes(tone - 1)" :aria-label="t('space.photoN', { n: tone })" @click="toggle(tone - 1)">
          <SpacePhoto :tone="tone - 1" />
          <span v-if="photos.includes(tone - 1)" class="num">{{ photos.indexOf(tone - 1) + 1 }}</span>
        </button>
      </div>
      <template v-if="cards.length">
        <span class="pick-label">{{ t('space.asks') }}</span>
        <div class="who">
          <button v-for="c in cards" :key="c.id" type="button" class="chip" :aria-pressed="asks.includes(c.id)" :data-person="c.id" @click="ask(c.id)"><AvatarBlob :seed="c.seed" :asset-id="c.avatarId" :size="26" shape="round" />{{ c.name }}</button>
        </div>
      </template>
    </div>
    <template #actions>
      <GlassButton block :disabled="!text.trim()" @click="submit">{{ t('space.publish') }}</GlassButton>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 12px; padding-bottom: 8px; }
  .as { align-self: flex-start; }
  .as, .chip { min-height: 38px; display: inline-flex; align-items: center; gap: 7px; padding: 0 14px 0 6px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); font-size: 13px; }
  .as:hover, .chip:hover { border-color: currentColor; }
  .chip[aria-pressed='true'] { background: var(--pill-bg); color: var(--pill-text); text-shadow: none; }
  .who { display: flex; flex-wrap: wrap; gap: 8px; }
  .pick-label { font-size: 12px; opacity: 0.75; }
  .pick { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; }
  .opt { position: relative; border-radius: 12px; }
  .opt[aria-pressed='true'] { outline: 2px solid var(--accent); outline-offset: 1px; }
  .num {
    position: absolute; right: 3px; top: 3px; width: 16px; height: 16px; border-radius: 50%; font-size: 10px; line-height: 16px; text-align: center;
    background: var(--badge-bg); color: var(--badge-text);
  }
}
</style>
