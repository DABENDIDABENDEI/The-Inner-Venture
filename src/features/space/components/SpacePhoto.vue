<script setup lang="ts">
// 動態裡的照片：先用夢幻漸層代替真的圖片；套組可以用 --photo-1～6 換掉。
const TONES = [
  'linear-gradient(160deg, #FFE3EE 0%, #B7C6FF 60%, #5C6FB8 100%)',
  'radial-gradient(circle at 30% 30%, #FFF4D6 0, #8FA6F0 50%, #2B3A78 100%)',
  'linear-gradient(200deg, #C9F0FF 0%, #9FB6FF 50%, #F7C8E0 100%)',
  'radial-gradient(circle at 70% 70%, #FFD6E8 0, #A8B8F5 45%, #3A4B8E 100%)',
  'linear-gradient(180deg, #2B3A78 0%, #7A8CE0 55%, #FFE9C9 100%)',
  'radial-gradient(circle at 50% 20%, #FFFFFF 0, #FFE3EE 30%, #9AA9E8 100%)',
]
defineProps<{ tone: number }>()
</script>

<template>
  <span class="ph" data-part="photo" :style="{ background: `var(--photo-${(tone % TONES.length) + 1}, ${TONES[tone % TONES.length]})` }" />
</template>

<style scoped>
@layer features {
  .ph { display: block; width: 100%; aspect-ratio: 1; border-radius: 12px; border: var(--photo-border, 1px solid rgb(var(--line-rgb) / 0.4)); }
}
</style>
