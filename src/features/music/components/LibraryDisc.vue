<script setup lang="ts">
// 資料夾右上角的唱片頭像，正在放歌時會轉；點了切換身分。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { getMe, setMe, type Me } from '@/core/identity'
import { IdentitySheet } from '@/ui'
import { useMyFace } from '../composables/useMyFace'
import CoverTile from './CoverTile.vue'
import type { MusicProfile } from '../types'

const props = defineProps<{ profile: MusicProfile; spin: boolean }>()
const emit = defineEmits<{ switched: [] }>()
const { t } = useI18n()
const face = useMyFace(() => props.profile)
const choosing = ref(false)
const current = ref('')
async function choose(): Promise<void> { current.value = (await getMe())?.id ?? ''; choosing.value = true }
async function become(me: Me): Promise<void> { await setMe(me.id); emit('switched') }
</script>

<template>
  <button type="button" class="ring" data-role="me" :aria-label="t('common.person.now', { name: profile.name })" @click="choose"><CoverTile :item="face" :size="70" shape="disc" :spin="spin" /></button>
  <IdentitySheet v-model:open="choosing" :current="current" :hint="t('music.library.meHint')" @pick="become" />
</template>

<style scoped>
@layer features {
  .ring { display: grid; place-items: center; border-radius: 50%; transition: transform 0.18s; }
  .ring:active { transform: scale(0.95); }
  @media (prefers-reduced-motion: reduce) { .ring { transition: none; } }
}
</style>
