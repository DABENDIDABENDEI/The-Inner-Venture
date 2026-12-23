<script setup lang="ts">
// 一張照片：有圖就顯示圖，沒有就用夢幻漸層代替；套組可以用 --photo-1～6 換掉。
const TONES = [
  'radial-gradient(circle at 30% 30%, #C9D6FF 0, #5C78D6 55%, #1E2A5C 100%)',
  'linear-gradient(170deg, #FFE3EE 0%, #8FA6F0 55%, #2B3A78 100%)',
  'radial-gradient(circle at 70% 65%, #FFF4D6 0, #6F86D6 40%, #18224E 100%)',
  'linear-gradient(200deg, #3A4B8E 0%, #9FB6FF 60%, #E8F1FF 100%)',
  'radial-gradient(circle at 40% 75%, #FFD6E8 0, #7A8CE0 45%, #1B2550 100%)',
  'radial-gradient(circle at 60% 25%, #FFFFFF 0, #A8C0FF 25%, #2B3A78 85%)',
]
defineProps<{ tone: number; src?: string; radius?: number }>()
</script>

<template>
  <span class="ph" :style="{ background: src ? `center / cover url(&quot;${src}&quot;)` : `var(--photo-${(tone % TONES.length) + 1}, ${TONES[tone % TONES.length]})`, borderRadius: `${radius ?? 12}px` }" data-part="photo" />
</template>

<style scoped>
@layer features {
  .ph { display: block; width: 100%; height: 100%; border: var(--photo-border, 1px solid rgb(var(--line-rgb) / 0.35)); box-shadow: 0 0 6px rgb(var(--halo-rgb) / 0.35); }
}
</style>
