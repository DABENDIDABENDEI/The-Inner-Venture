<script setup lang="ts">
import { useAssetUrl } from '@/core/assets'
import type { CharacterSummary } from '@/core/identity'
import { coverImage } from '../books'
import type { BookDetails, Design } from '../types'

const props = defineProps<{ book?: BookDetails; design?: Design; cards?: CharacterSummary[] }>()
const url = useAssetUrl(() => props.book && coverImage(props.book, props.cards ?? []))
</script>

<template>
  <span class="spine" :data-design="design ?? book?.design" aria-hidden="true">
    <img v-if="url" :src="url" alt="" />
  </span>
</template>

<style scoped>
@layer features {
  .spine {
    position: relative; display: block; flex: none; width: 45px; aspect-ratio: 3 / 4;
    overflow: hidden; border-radius: 5px 10px 10px 5px; box-shadow: var(--glass-shadow);
    background: url('../covers.webp') center / 300% 100% no-repeat;
  }
  .spine::after { content: ''; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 4px 0 var(--hairline), inset 0 0 0 1px var(--glass-border); }
  .spine[data-design='rain'] { background-position: left; }
  .spine[data-design='moon'] { background-position: right; }
  img { width: 100%; height: 100%; object-fit: cover; }
  @container phone (min-width: 600px) { .spine { width: 54px; } }
}
</style>
