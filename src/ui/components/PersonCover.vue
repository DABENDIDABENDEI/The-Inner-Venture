<script setup lang="ts">
// 一位角色或身分的封面：有圖片就鋪滿，沒有就用底色加上名字的第一個字（--portrait-1～6，不跟套組的頭像，免得字疊在圖案上）。大小由外面決定。
import { computed } from 'vue'
import { useAssetUrl } from '@/core/assets'
import type { Person } from '@/core/identity'

const props = defineProps<{ person: Pick<Person, 'name' | 'seed' | 'avatarId'> }>()
const src = useAssetUrl(() => props.person.avatarId)
const first = computed(() => [...props.person.name.trim()][0] ?? '')
</script>

<template>
  <span class="cover" data-part="person-cover" aria-hidden="true" :style="src ? undefined : { background: `var(--portrait-${(person.seed % 6) + 1})` }">
    <img v-if="src" :src="src" alt="" loading="lazy" decoding="async" draggable="false">
    <b v-else>{{ first }}</b>
  </span>
</template>

<style scoped>
@layer components {
  .cover { position: relative; display: grid; place-items: center; overflow: hidden; container-type: size; background: var(--ghost-bg); }
  .cover:not(:has(img))::before { content: ''; position: absolute; width: 130cqmin; aspect-ratio: 1; left: 32%; top: 48%; border: 1px solid var(--portrait-ink); border-radius: 50%; opacity: 0.2; }
  img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; }
  b { font-family: var(--font-serif); font-size: 44cqmin; font-weight: 400; line-height: 1; color: var(--portrait-ink); opacity: 0.94; }
}
</style>
