<script setup lang="ts">
// 拉黑以後，輸入框換成這一條：說明和「解除拉黑」。對話和短信共用。
import GlassButton from './GlassButton.vue'

defineProps<{ text: string; action: string }>()
const emit = defineEmits<{ free: [] }>()
</script>

<template>
  <div class="shut" data-part="blocked-bar">
    <span>{{ text }}</span>
    <GlassButton size="sm" variant="ghost" @click="emit('free')">{{ action }}</GlassButton>
  </div>
</template>

<style scoped>
@layer components {
  .shut {
    min-height: 54px; padding: 8px 10px 8px 18px; display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 13px; line-height: 1.5;
    border: 1px solid var(--glass-border); border-radius: 26px; background: var(--glass-bg);
  }
  .shut > :last-child { flex: none; }
}
</style>
