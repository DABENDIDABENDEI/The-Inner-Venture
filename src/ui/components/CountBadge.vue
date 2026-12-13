<script setup lang="ts">
defineProps<{ count: number; label?: string }>()
</script>

<template>
  <span v-if="count > 0" data-part="badge" class="badge" :aria-label="label">{{ count > 99 ? '99+' : count }}</span>
</template>

<style scoped>
@layer components {
  .badge {
    min-width: 20px; height: 20px; padding: 0 5px; border-radius: 10px; display: inline-block; text-align: center;
    background: var(--badge-bg); color: var(--badge-text); font-size: 11px; font-weight: var(--weight-regular);
    line-height: 20px; text-shadow: none; box-shadow: var(--badge-glow);
  }
}
</style>
