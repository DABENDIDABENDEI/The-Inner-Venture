<script setup lang="ts">
// 發動態：寫字的地方就是發出去的樣子（底色、心情、地點、照片都直接看到）。下面選誰會看到，工具和發布在拇指旁邊。
import { computed, ref, toRef, useTemplateRef } from 'vue'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, BottomSheet, GlassButton, Icon, PeopleSheet } from '@/ui'
import { MAX_IMAGES, useCompose, type Invite } from '../composables/useCompose'
import { MOOD_ICONS } from '../logic/moods'
import type { PostContent, SpaceHome } from '../types'
import CardChip from './CardChip.vue'
import ComposeText from './ComposeText.vue'
import ComposeTools from './ComposeTools.vue'
import SpacePhoto from './SpacePhoto.vue'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ me?: SpaceHome['me'] }>()
const emit = defineEmits<{ publish: [content: PostContent, invite: Invite, saved: () => void]; switch: [] }>()
const { t } = useI18n()
const compose = useCompose(toRef(open))
const { draft, cards, asks, passers, ask, ready, dirty, clear } = compose
const tools = useTemplateRef<{ pick: () => void }>('tools')
/** 有照片或附了東西時，底色不會用到。 */
const paper = computed(() => (draft.images.length ? undefined : draft.paper))

/** 角色多的時候只列最近聊天的幾位和選著的，其他的從「更多」挑。 */
const NEAR = 6
const near = computed(() => cards.value.filter((c, i) => i < NEAR || asks.value.includes(c.id)))
const choosing = ref(false)
function chose(ids: string[]): void {
  asks.value = ids
  choosing.value = false
}

function submit(): void {
  if (ready.value) emit('publish', compose.content(), compose.remember(), clear)
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('space.compose')" :dirty="dirty" :save-text="t('space.publish')" @save="submit" @discard="clear">
    <div class="form">
      <div v-if="me" class="head">
        <button type="button" class="as" data-role="me" :aria-label="t('space.postAs', { name: me.name })" @click="emit('switch')"><AvatarBlob :seed="me.seed" :asset-id="me.avatarId" :size="42" shape="round" /><span class="name">{{ me.name }}<Icon name="down" :size="14" /></span></button>
        <span v-if="draft.mood" class="mood"><Icon :name="MOOD_ICONS[draft.mood]" :size="14" />{{ t(`space.moods.${draft.mood}`) }}</span>
        <span v-if="draft.place.trim()" class="place">{{ t('space.inPlace', { place: draft.place }) }}</span>
      </div>
      <ComposeText v-model="draft.text" :paper="paper" />
      <div v-if="draft.images.length" class="photos">
        <button v-for="(id, i) in draft.images" :key="id" type="button" class="photo" :aria-label="t('space.tools.dropPhoto', { n: i + 1 })" @click="draft.images.splice(i, 1)"><SpacePhoto :asset-id="id" /><span class="x"><Icon name="close" :size="14" /></span></button>
        <button v-if="draft.images.length < MAX_IMAGES" type="button" class="photo add" :aria-label="t('space.tools.morePhotos')" @click="tools?.pick()"><Icon name="plus" /></button>
      </div>
      <div v-if="draft.card" class="picked"><CardChip :card="draft.card" still /><GlassButton variant="ghost" size="sm" @click="draft.card = undefined">{{ t('space.tools.dropCard') }}</GlassButton></div>
      <div class="who" role="group" :aria-label="t('space.asks')">
        <span class="pick-label">{{ t('space.asks') }}</span>
        <button type="button" class="chip" :aria-pressed="passers" data-person="passers" @click="passers = !passers"><span class="crowd"><Icon name="users" :size="15" /></span>{{ t('space.passers') }}</button>
        <button v-for="c in near" :key="c.id" type="button" class="chip" :aria-pressed="asks.includes(c.id)" :data-person="c.id" @click="ask(c.id)"><AvatarBlob :seed="c.seed" :asset-id="c.avatarId" :size="26" shape="round" />{{ c.name }}</button>
        <button v-if="cards.length > NEAR" type="button" class="chip more" data-act="more" @click="choosing = true"><Icon name="search" :size="16" />{{ t('space.moreAsks', { n: cards.length }) }}</button>
      </div>
    </div>
    <template #actions>
      <ComposeTools ref="tools" :compose="compose"><GlassButton :disabled="!ready" class="publish" @click="submit">{{ t('space.publish') }}</GlassButton></ComposeTools>
    </template>
  </BottomSheet>
  <PeopleSheet v-model:open="choosing" :title="t('space.asks')" :start="asks" @done="chose" />
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 12px; padding-bottom: 8px; }
  .head { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 10px; font-size: 13px; }
  .as { min-height: 44px; max-width: 100%; display: flex; align-items: center; gap: 10px; }
  .name { min-width: 0; display: flex; align-items: center; gap: 5px; font-size: 15px; }
  .mood { display: inline-flex; align-items: center; gap: 4px; color: var(--accent); }
  .place { min-width: 0; opacity: 0.8; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .photos { display: flex; gap: 8px; margin-inline: -20px; padding-inline: 20px; overflow-x: auto; scrollbar-width: none; }
  .photo { position: relative; flex: none; width: 120px; height: 120px; }
  .add { display: grid; place-items: center; border: 1px dashed var(--ghost-border); border-radius: 14px; }
  .x { position: absolute; right: 6px; top: 6px; padding: 5px; border-radius: 50%; background: rgb(var(--paper-ink-rgb) / 0.6); color: rgb(var(--paper-base-rgb)); }
  .picked { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 8px; }
  .who { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding-top: 12px; border-top: 1px solid var(--hairline); }
  .pick-label { flex: 0 0 100%; font-size: 13px; opacity: 0.82; }
  .chip { min-height: 40px; display: inline-flex; align-items: center; gap: 7px; padding: 0 14px 0 7px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); font-size: 13.5px; }
  .more { padding-inline: 12px 14px; }
  .chip:hover { border-color: currentColor; }
  .chip[aria-pressed='true'] { background: var(--pill-bg); color: var(--pill-text); text-shadow: none; }
  .crowd { width: 26px; height: 26px; display: grid; place-items: center; border-radius: 50%; background: rgb(var(--mint-rgb) / 0.35); }
  .publish { flex: none; }
}
</style>
