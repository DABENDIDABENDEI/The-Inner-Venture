<script setup lang="ts">
// 一個人的頭像，點了去他的主頁。路人沒有照片，用名字的第一個字分辨。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { AvatarBlob } from '@/ui'
import { passerTone, personRoute } from '../logic/look'
import type { Someone, SpacePerson } from '../types'

const props = withDefaults(defineProps<{ who: SpacePerson; by: Someone; size?: number; still?: boolean }>(), { size: 40 })
const { t } = useI18n()
const to = computed(() => (props.still ? undefined : personRoute(props.by)))
const letter = computed(() => (props.by.author === 'passer' ? [...props.who.name][0] : ''))
</script>

<template>
  <component :is="to ? 'RouterLink' : 'span'" :to="to" class="face" :data-author="by.author" :aria-label="to ? t('space.visit', { name: who.name }) : undefined">
    <span v-if="letter" class="letter" data-part="avatar" aria-hidden="true" :style="{ width: `${size}px`, height: `${size}px`, fontSize: `${size * 0.42}px`, background: passerTone(who.name) }">{{ letter }}</span>
    <AvatarBlob v-else :seed="who.seed" :asset-id="who.avatarId" :size="size" shape="round" />
  </component>
</template>

<style scoped>
@layer features {
  .face { position: relative; flex: none; display: block; border-radius: 50%; color: inherit; text-decoration: none; }
  .letter { display: grid; place-items: center; border: 1px solid rgb(var(--ink-rgb) / 0.5); border-radius: 50%; line-height: 1; text-shadow: 0 0 3px rgb(var(--well-rgb) / 0.9), 0 1px 6px rgb(var(--well-rgb) / 0.9); box-shadow: 0 0 8px rgb(var(--halo-rgb) / 0.35); }
}
</style>
