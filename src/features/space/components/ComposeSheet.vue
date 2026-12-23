<script setup lang="ts">
// 發動態：以誰的身分、寫字、照片和小裝飾、叫誰來看。路人要不要來也在同一排選。
import { toRef } from 'vue'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, BottomSheet, GlassButton, Icon, TextField } from '@/ui'
import { useCompose, type Invite } from '../composables/useCompose'
import type { PostContent, SpaceHome } from '../types'
import ComposeTools from './ComposeTools.vue'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ me?: SpaceHome['me'] }>()
const emit = defineEmits<{ publish: [content: PostContent, invite: Invite, saved: () => void]; switch: [] }>()
const { t } = useI18n()
const compose = useCompose(toRef(open))
const { draft, cards, asks, passers, ask, ready, dirty, clear } = compose

function submit(): void {
  if (ready.value) emit('publish', compose.content(), compose.remember(), clear)
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('space.compose')" :dirty="dirty" :save-text="t('space.publish')" @save="submit" @discard="clear">
    <div class="form">
      <button v-if="me" type="button" class="as" data-role="me" @click="emit('switch')"><AvatarBlob :seed="me.seed" :size="26" shape="round" />{{ t('space.postAs', { name: me.name }) }}</button>
      <TextField v-model="draft.text" multiline :rows="4" :label="t('space.compose')" :placeholder="t('space.placeholder')" />
      <ComposeTools :compose="compose" />
      <span class="pick-label">{{ t('space.asks') }}</span>
      <div class="who">
        <button type="button" class="chip" :aria-pressed="passers" data-person="passers" @click="passers = !passers"><span class="crowd"><Icon name="users" :size="15" /></span>{{ t('space.passers') }}</button>
        <button v-for="c in cards" :key="c.id" type="button" class="chip" :aria-pressed="asks.includes(c.id)" :data-person="c.id" @click="ask(c.id)"><AvatarBlob :seed="c.seed" :asset-id="c.avatarId" :size="26" shape="round" />{{ c.name }}</button>
      </div>
    </div>
    <template #actions>
      <GlassButton block :disabled="!ready" @click="submit">{{ t('space.publish') }}</GlassButton>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 14px; padding-bottom: 8px; }
  .as { align-self: flex-start; }
  .as, .chip { min-height: 38px; display: inline-flex; align-items: center; gap: 7px; padding: 0 14px 0 6px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); font-size: 13px; }
  .as:hover, .chip:hover { border-color: currentColor; }
  .chip[aria-pressed='true'] { background: var(--pill-bg); color: var(--pill-text); text-shadow: none; }
  .crowd { width: 26px; height: 26px; display: grid; place-items: center; border-radius: 50%; background: rgb(var(--mint-rgb) / 0.35); }
  .who { display: flex; flex-wrap: wrap; gap: 8px; }
  .pick-label { margin-bottom: -4px; font-size: 12px; opacity: 0.85; }
}
</style>
