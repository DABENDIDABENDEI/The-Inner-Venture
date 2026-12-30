<script setup lang="ts">
// 聊天信息裡的一段：編號、標題，下面一張卡片。
defineProps<{ no: string; title: string }>()
</script>

<template>
  <h2><span>{{ no }}</span>{{ title }}</h2>
  <section><slot /></section>
</template>

<style scoped>
@layer features {
  h2 { display: flex; align-items: center; gap: 10px; min-height: 46px; font-size: 16px; font-weight: 600; }
  h2 span { color: var(--accent); font: 12px monospace; }
  h2::after { content: ''; flex: 1; height: 1px; background: var(--hairline); }
  section { padding-inline: 16px; background: var(--info-card, var(--panel-bg)); border: 1px solid var(--hairline); border-radius: 19px; }
}
</style>
