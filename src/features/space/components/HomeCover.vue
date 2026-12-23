<script setup lang="ts">
// 我的主頁：封面、頭像（點了換身分）、簽名（點了改）、數字，和最近來過的人。
import { computed } from 'vue'
import { useAssetUrl } from '@/core/assets'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, Icon } from '@/ui'
import { coverOf } from '../logic/look'
import { timeText } from '../logic/time'
import type { SpaceHome, SpacePost } from '../types'
import Face from './Face.vue'

const props = defineProps<{ home: SpaceHome; posts: SpacePost[]; now: number }>()
const emit = defineEmits<{ switch: []; edit: []; visitors: [] }>()
const { t } = useI18n()
const url = useAssetUrl(() => props.home.coverId)
const cover = computed(() => (url.value ? `center / cover url("${url.value}")` : coverOf(props.home.cover)))
const likes = computed(() => props.posts.reduce((n, p) => n + p.likes, 0))
/** 同一個人連續來好幾次只算一個頭像。 */
const latest = computed(() => {
  const came = props.home.visits.filter((v) => v.at <= props.now)
  return came.filter((v, i) => came.findIndex((x) => x.characterId === v.characterId && x.passerId === v.passerId) === i).slice(0, 4)
})
</script>

<template>
  <section class="hero" data-part="space-hero">
    <div class="cover" :style="{ background: cover }">
      <button type="button" class="edit" :aria-label="t('space.editHome')" @click="emit('edit')"><Icon name="palette" :size="17" /></button>
    </div>
    <div class="me">
      <button type="button" class="ava" data-role="me" :aria-label="t('space.switchMe', { name: home.me.name })" @click="emit('switch')"><AvatarBlob :seed="home.me.seed" :size="68" shape="round" /></button>
      <div class="who">
        <p class="name">{{ home.me.name }}</p>
        <button type="button" class="sign serif" @click="emit('edit')">{{ home.sign || t('space.signPh') }}</button>
      </div>
    </div>
    <div class="stats">
      <span><b>{{ posts.length }}</b>{{ t('space.posts') }}</span>
      <span><b>{{ likes }}</b>{{ t('space.likes') }}</span>
      <button type="button" class="came" @click="emit('visitors')">
        <span class="faces"><Face v-for="v in latest" :key="v.characterId ?? v.passerId" :who="v.who" :by="v" :size="24" still /></span>
        <span class="last">{{ latest.length ? t('space.lastCame', { name: latest[0].who.name, time: timeText(latest[0], now) }) : t('space.nobodyCame') }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
@layer features {
  .hero { margin-bottom: 14px; }
  .cover { position: relative; height: 104px; border-radius: 24px; border: 1px solid var(--glass-border); box-shadow: var(--glass-shadow); }
  .edit { position: absolute; right: 6px; top: 6px; width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; }
  .edit::before { content: ''; position: absolute; inset: 5px; border-radius: 50%; background: rgb(var(--well-rgb) / 0.35); }
  .edit :deep(svg) { position: relative; }
  .me { position: relative; display: flex; align-items: flex-end; gap: 12px; margin-top: -30px; padding-inline: 14px; }
  .ava { flex: none; border: 3px solid rgb(var(--ink-rgb) / 0.85); border-radius: 50%; }
  .who { flex: 1; min-width: 0; }
  .name { font-size: 17px; letter-spacing: 1px; line-height: 1.4; }
  .sign { display: block; max-width: 100%; min-height: 24px; font-size: 14px; line-height: 1.4; text-align: start; opacity: 0.9; }
  .name, .sign, .last { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .stats { display: flex; align-items: center; gap: 16px; padding: 8px 14px 0; font-size: 12px; }
  .stats > span { flex: none; display: flex; align-items: baseline; gap: 4px; }
  .stats b { font-size: 16px; font-weight: var(--weight-regular); }
  .came { flex: 1; min-width: 0; min-height: 40px; display: flex; align-items: center; justify-content: flex-end; gap: 8px; font-size: 12px; }
  .last { min-width: 0; opacity: 0.85; }
  .faces { flex: none; display: flex; }
  .faces > * + * { margin-inline-start: -8px; }
  @container phone (max-height: 700px) { .cover { height: 76px; } }
}
</style>
