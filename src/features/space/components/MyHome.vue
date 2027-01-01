<script setup lang="ts">
// 「我的」分頁：自己的主頁，格子牆或一則一則看。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { readSetting } from '@/core/storage'
import { AvatarBlob, GlassButton, Icon } from '@/ui'
import type { PostActions } from '../composables/usePostActions'
import type { Space } from '../composables/useSpace'
import { coverOf } from '../logic/look'
import { timeText } from '../logic/time'
import type { SpaceHome, SpacePost } from '../types'
import Face from './Face.vue'
import HomeSheet from './HomeSheet.vue'
import PostGrid from './PostGrid.vue'
import PostList from './PostList.vue'
import ProfileHead from './ProfileHead.vue'
import ViewSwitch from './ViewSwitch.vue'
import VisitorSheet from './VisitorSheet.vue'

const props = defineProps<{ home: SpaceHome; posts: SpacePost[]; space: Space; actions: PostActions }>()
const emit = defineEmits<{ switch: [] }>()
const { t } = useI18n()
const { now } = props.space
const view = ref(readSetting<'grid' | 'list'>('space.view.me', 'grid'))
const editing = ref(false)
const visiting = ref(false)
const stats = computed(() => [
  { id: 'posts', n: props.posts.length, label: t('space.posts') },
  { id: 'likes', n: props.posts.reduce((n, p) => n + p.likes, 0), label: t('space.likes') },
  { id: 'came', n: props.home.visitors, label: t('space.visits'), link: true },
])
/** 同一個人連續來好幾次只算一個頭像。 */
const latest = computed(() => {
  const came = props.home.visits.filter((v) => v.at <= now.value)
  return came.filter((v, i) => came.findIndex((x) => x.characterId === v.characterId && x.passerId === v.passerId) === i).slice(0, 3)
})
</script>

<template>
  <ProfileHead :name="home.me.name" :cover="coverOf(home.cover)" :cover-id="home.coverId" :cover-label="t('space.swapCover')" :stats="stats" @stat="visiting = true" @cover="editing = true">
    <template #avatar><button type="button" class="ava" data-role="me" :aria-label="t('common.person.now', { name: home.me.name })" @click="emit('switch')"><AvatarBlob :seed="home.me.seed" :asset-id="home.me.avatarId" :size="84" shape="round" /><span class="swap"><Icon name="users" :size="13" /></span></button></template>
    <template #actions><GlassButton variant="ghost" @click="editing = true"><Icon name="palette" :size="16" />{{ t('space.editHome') }}</GlassButton></template>
    <template #bio><button type="button" class="sign" @click="editing = true">{{ home.sign || t('space.signPh') }}</button></template>
  </ProfileHead>
  <button v-if="latest.length" type="button" class="latest" @click="visiting = true"><span class="faces"><Face v-for="v in latest" :key="v.characterId ?? v.passerId" :who="v.who" :by="v" :size="24" still /></span>{{ t('space.lastCame', { name: latest[0].who.name, time: timeText(latest[0], now) }) }}</button>
  <ViewSwitch v-model="view" place="me" />
  <PostGrid v-if="view === 'grid' && posts.length" :posts="posts" />
  <PostList v-else :posts="posts" :space="space" :actions="actions" :empty="t('space.empty.me')" />
  <HomeSheet v-model:open="editing" :home="home" />
  <VisitorSheet v-model:open="visiting" :home="home" :now="now" />
</template>

<style scoped>
@layer features {
  .ava { position: relative; display: block; border-radius: 50%; }
  .swap { position: absolute; right: -2px; bottom: -2px; width: 26px; height: 26px; display: grid; place-items: center; border-radius: 50%; background: var(--pill-bg); color: var(--pill-text); }
  .sign { display: block; max-width: 100%; min-height: 28px; font-size: 14.5px; line-height: 1.6; text-align: start; overflow-wrap: anywhere; opacity: 0.88; }
  .latest { width: 100%; min-height: 44px; display: flex; align-items: center; gap: 8px; padding: 0 16px 8px; font-size: 13px; opacity: 0.88; }
  .faces { display: flex; }
  .faces > * + * { margin-inline-start: -8px; }
}
</style>
