<script setup lang="ts">
// 首頁套組的選擇卡：小小一塊桌面，點了整個首頁一起換。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon, type IconName } from '@/ui'
import SegPick from '../components/customize/SegPick.vue'
import { homePack, packScope } from '../customize/store'
import { PACKS, PACK_SCOPES, artOf, artTone } from './packs'

const { t } = useI18n()
const scopes = computed(() => PACK_SCOPES.map((v) => ({ v, label: t(`shell.packs.scope.${v}`) })))
const SAMPLE: { key: string; icon: IconName }[] = [
  { key: 'app:worldbook', icon: 'book' }, { key: 'app:music', icon: 'music' }, { key: 'app:chat', icon: 'chat' }, { key: 'app:space', icon: 'star' },
]
</script>

<template>
  <div class="packs" role="group" :aria-label="t('shell.packs.title')">
    <button
      v-for="p in PACKS" :key="p" type="button" class="pack" :data-pack-id="p" :aria-pressed="homePack === p"
      :data-state="homePack === p ? 'on' : 'off'" @click="homePack = p"
    >
      <span class="desk" :data-look="p" aria-hidden="true">
        <span v-for="s in SAMPLE" :key="s.key" class="ic" :class="{ art: artOf(p, s.key) }" :data-tone="artTone(artOf(p, s.key))">
          <img v-if="artOf(p, s.key)" :src="artOf(p, s.key)" :data-art-set="p" alt="">
          <Icon v-else :name="s.icon" :size="18" />
        </span>
      </span>
      <span class="name">{{ t(`shell.packs.names.${p}`) }}</span>
      <span class="line">{{ t(`shell.packs.lines.${p}`) }}</span>
    </button>
  </div>
  <div v-if="homePack !== 'glass'" class="scope" data-part="pack-scope"><span>{{ t('shell.packs.scope.title') }}</span><SegPick v-model="packScope" :options="scopes" :label="t('shell.packs.scope.title')" /></div>
</template>

<style scoped>
@layer components {
  .packs { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: 12px; }
  .scope { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; font-size: 12.5px; }
  .pack { display: flex; flex-direction: column; align-items: center; gap: 2px; color: inherit; text-align: center; }
  .desk {
    width: 100%; height: 116px; margin-bottom: 5px; padding: 8px; border-radius: 18px; display: grid; grid-template-columns: repeat(2, 40px); place-content: center; gap: 8px;
    background: var(--pack-paper, var(--wallpaper)); border: 1px solid var(--ghost-border);
  }
  .pack[data-state='on'] .desk { outline: 2px solid var(--accent); outline-offset: 3px; }
  .ic { width: 40px; height: 40px; display: grid; place-items: center; border-radius: 13px; border: 1px solid var(--glass-border); background: var(--icon-bg); box-shadow: var(--icon-shadow); }
  .ic.art { border: 0; background: var(--art-plate, none); box-shadow: none; }
  .ic img { width: 38px; height: 38px; }
  .name { font-size: 13px; }
  .line { font-size: 11px; opacity: 0.75; }
}
</style>
