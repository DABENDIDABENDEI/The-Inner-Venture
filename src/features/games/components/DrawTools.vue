<script setup lang="ts">
// 畫圖的工具：顏色、粗細、復原、清空。
import { useI18n } from '@/core/i18n'
import { GlassButton, Icon } from '@/ui'
import { PENS, WIDTHS } from '../logic/strokes'

const pen = defineModel<number>('pen', { required: true })
const width = defineModel<number>('width', { required: true })
defineProps<{ empty: boolean }>()
const emit = defineEmits<{ undo: []; clear: [] }>()
const { t } = useI18n()
</script>

<template>
  <div class="tools" data-part="draw-tools">
    <div class="group" role="group" :aria-label="t('games.draw.pen')">
      <button v-for="(name, i) in PENS" :key="name" type="button" class="pen" :data-pen="name" :aria-pressed="pen === i" :aria-label="t(`games.draw.pens.${name}`)" @click="pen = i"><i /></button>
    </div>
    <div class="group" role="group" :aria-label="t('games.draw.width')">
      <button v-for="(w, i) in WIDTHS" :key="w" type="button" class="pen" :aria-pressed="width === i" :aria-label="t(`games.draw.widths.${i}`)" @click="width = i"><i class="dot" :style="{ '--size': `${4 + i * 5}px` }" /></button>
    </div>
    <GlassButton variant="round" class="tool" :aria-label="t('games.draw.undo')" data-act="undo" :disabled="empty" @click="emit('undo')"><Icon name="undo" :size="18" /></GlassButton>
    <GlassButton variant="round" class="tool" :aria-label="t('games.draw.clear')" data-act="clear" :disabled="empty" @click="emit('clear')"><Icon name="trash" :size="18" /></GlassButton>
  </div>
</template>

<style scoped>
@layer features {
  .tools { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  .group { flex: 5 1 0; min-width: 0; max-width: 190px; display: flex; justify-content: space-between; }
  .group + .group { flex-grow: 3; max-width: 114px; }
  .pen { flex: 1; min-width: 0; height: 44px; display: flex; align-items: center; justify-content: center; }
  .pen i { --ink: var(--pen-ink); width: 20px; height: 20px; border-radius: 50%; background: var(--ink); box-shadow: 0 0 0 1px rgb(var(--ink-rgb) / 0.25); }
  .pen[aria-pressed='true'] i { box-shadow: 0 0 0 2px var(--glass-solid), 0 0 0 4px var(--text); }
  .pen[data-pen='red'] i { --ink: var(--pen-red); }
  .pen[data-pen='orange'] i { --ink: var(--pen-orange); }
  .pen[data-pen='green'] i { --ink: var(--pen-green); }
  .pen[data-pen='blue'] i { --ink: var(--pen-blue); }
  .pen .dot { --ink: var(--text); width: var(--size); height: var(--size); }
  .pen[aria-pressed='true'] .dot { box-shadow: 0 0 0 4px var(--accent-soft), 0 0 0 5px var(--accent); }
  @container phone (max-width: 359px) { .tools { gap: 2px; } }
}
</style>
