<script setup lang="ts">
import { computed } from 'vue'
import { ICON_PATHS, type IconName } from '../icons/paths'

const props = withDefaults(defineProps<{ name: IconName; size?: number; strokeWidth?: number }>(), { size: 22, strokeWidth: 1.5 })
const d = computed(() => ICON_PATHS[props.name])
</script>

<template>
  <svg class="icon" viewBox="0 0 24 24" :width="size" :height="size" :style="{ strokeWidth }" aria-hidden="true">
    <path :d="d" />
  </svg>
</template>
