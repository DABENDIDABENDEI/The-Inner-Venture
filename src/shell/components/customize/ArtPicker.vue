<script setup lang="ts">
// 換一個圖示：跟隨套組、每一套的圖、線條圖示，可以混著用。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { ICON_NAMES, Icon } from '@/ui'
import { ART_SETS, artTone, artUrl, packArts } from '../../packs/packs'

const model = defineModel<string>({ required: true })
/** auto：不換圖示的那個按鈕叫什麼。 */
defineProps<{ auto?: string }>()
const { t } = useI18n()
const groups = computed(() => ART_SETS.map((id) => ({ id, arts: packArts(id) })))
</script>

<template>
  <button type="button" class="auto" :aria-pressed="!model" :data-state="model ? 'off' : 'on'" @click="model = ''">{{ auto ?? t('shell.edit.artAuto') }}</button>
  <section v-for="g in groups" :key="g.id">
    <h3>{{ t(`shell.packs.names.${g.id}`) }}</h3>
    <div class="arts">
      <button
        v-for="(a, i) in g.arts" :key="a" type="button" class="art" :data-art="a" :data-plate="artTone(artUrl(a))" :aria-pressed="model === a"
        :aria-label="t('shell.edit.artPick', { n: i + 1 })" @click="model = a"
      >
        <img :src="artUrl(a)" alt="" draggable="false">
      </button>
    </div>
  </section>
  <section>
    <h3>{{ t('shell.edit.srcLine') }}</h3>
    <div class="arts">
      <button
        v-for="(n, i) in ICON_NAMES" :key="n" type="button" class="art line" :data-art="`line/${n}`" :aria-pressed="model === `line/${n}`"
        :aria-label="t('shell.edit.artLine', { n: i + 1 })" @click="model = `line/${n}`"
      >
        <Icon :name="n" />
      </button>
    </div>
  </section>
</template>

<style scoped>
@layer components {
  h3 { margin-bottom: 6px; font-size: 12px; font-weight: var(--weight-regular); opacity: 0.8; }
  .auto { flex: none; align-self: flex-start; min-height: 36px; padding: 0 16px; border-radius: 18px; border: 1px solid var(--ghost-border); color: inherit; font-size: 12.5px; }
  .auto[data-state='on'] { background: var(--pill-bg); color: var(--pill-text); }
  .arts { display: grid; grid-template-columns: repeat(auto-fill, minmax(48px, 1fr)); gap: 8px; }
  .art { aspect-ratio: 1; padding: 5px; display: grid; place-items: center; border-radius: 14px; border: 2px solid transparent; background: var(--art-bg); }
  .art img { width: 100%; height: 100%; }
  .line { background: var(--ghost-bg); color: inherit; }
  .art[data-plate] { --rim: 2px; }
  .art[aria-pressed='true'] { border-color: var(--accent); --it-bc: var(--accent); }
}
</style>
