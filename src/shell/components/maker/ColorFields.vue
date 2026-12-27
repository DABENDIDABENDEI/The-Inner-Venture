<script setup lang="ts">
// 製作美化包的「顏色」：先挑一組配色，再一個一個改。深色模式預設照淺色的自動配，改了其中一個就變成自己選的。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { ToggleSwitch } from '@/ui'
import type { Mode, PackDraft } from '../../composables/usePackDraft'
import { darkPalette } from '../../packs/mine'
import { PALETTE_KEYS, PRESETS, PRESET_IDS, darkOf, isHex, weakSpots, type Palette, type PaletteKey } from '../../packs/palette'

const draft = defineModel<PackDraft>({ required: true })
const props = defineProps<{ mode: Mode }>()
const { t } = useI18n()
const auto = computed({
  get: () => !draft.value.dark,
  set: (v) => { draft.value.dark = v ? undefined : darkOf(draft.value.light) },
})
const colors = computed<Palette>(() => (props.mode === 'dark' ? darkPalette(draft.value) : draft.value.light))
const weak = computed<PaletteKey[]>(() => weakSpots(colors.value))
const same = (p: Palette): boolean => PALETTE_KEYS.every((k) => p[k] === draft.value.light[k])
function set(k: PaletteKey, e: Event): void {
  const input = e.target as HTMLInputElement
  const text = input.value.trim().replace(/^#?/, '#').toUpperCase()
  if (!isHex(text)) { input.value = colors.value[k]; return }
  draft.value[props.mode] = { ...colors.value, [k]: text }
}
</script>

<template>
  <div v-if="mode === 'light'" class="presets" role="group" :aria-label="t('shell.maker.presets')">
    <button v-for="id in PRESET_IDS" :key="id" type="button" class="preset" :data-preset="id" :aria-pressed="same(PRESETS[id])" @click="draft.light = { ...PRESETS[id] }">
      <span class="swatch" :style="{ background: PRESETS[id].paper }"><i :style="{ background: PRESETS[id].mine }" /><i :style="{ background: PRESETS[id].button }" /></span>
      {{ t(`shell.maker.preset.${id}`) }}
    </button>
  </div>
  <div v-else class="row auto"><span>{{ t('shell.maker.autoDark') }}</span><ToggleSwitch v-model="auto" :label="t('shell.maker.autoDark')" /></div>
  <div class="list">
    <div v-for="k in PALETTE_KEYS" :key="k" class="row" :data-color="k">
      <label class="pick">
        <input type="color" :value="colors[k]" @input="set(k, $event)">
        <span class="what">{{ t(`shell.maker.colors.${k}`) }}<small v-if="weak.includes(k)" role="status">{{ t(k === 'accent' ? 'shell.maker.weakAccent' : 'shell.maker.weak') }}</small></span>
      </label>
      <input class="hex" type="text" maxlength="7" autocapitalize="characters" autocomplete="off" spellcheck="false" :value="colors[k]" :aria-label="t('shell.maker.hex', { name: t(`shell.maker.colors.${k}`) })" @change="set(k, $event)">
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .presets { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px; }
  .preset { padding: 4px 0; display: flex; flex-direction: column; align-items: center; gap: 5px; font-size: 12px; color: inherit; }
  .swatch { width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; gap: 3px; border: 1px solid var(--ghost-border); border-radius: 50%; }
  .swatch i { width: 11px; height: 11px; border-radius: 50%; }
  .preset[aria-pressed='true'] .swatch { outline: 2px solid var(--control); outline-offset: 2px; }
  .list { padding: 2px 14px; border: 1px solid var(--glass-border); border-radius: 20px; background: var(--row-bg); }
  .row { min-height: 52px; display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 14px; }
  .list .row + .row { border-top: 1px solid var(--hairline); }
  .auto { padding: 0 14px; border: 1px solid var(--glass-border); border-radius: 20px; background: var(--row-bg); }
  .pick { flex: 1; min-width: 0; min-height: 48px; display: flex; align-items: center; gap: 12px; cursor: pointer; }
  .what { min-width: 0; display: flex; flex-direction: column; line-height: 1.35; }
  small { font-size: 11.5px; color: var(--danger); }
  input[type='color'] { flex: none; width: 34px; height: 34px; padding: 0; border: 1px solid var(--ghost-border); border-radius: 50%; background: none; appearance: none; overflow: hidden; cursor: pointer; }
  input[type='color']::-webkit-color-swatch-wrapper { padding: 0; }
  input[type='color']::-webkit-color-swatch { border: 0; border-radius: 50%; }
  input[type='color']::-moz-color-swatch { border: 0; border-radius: 50%; }
  .hex { flex: none; width: 88px; height: 34px; padding: 0 8px; border: 1px solid var(--ghost-border); border-radius: 12px; background: none; color: inherit; font-size: 13px; text-align: center; font-variant-numeric: tabular-nums; }
}
</style>
