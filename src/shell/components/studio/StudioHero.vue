<script setup lang="ts">
// 圖示和排版分頁上方的桌面預覽：兩排圖示加底部欄，照目前的樣式、大小、間距畫。往下捲時停在上面。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon, type IconName } from '@/ui'
import { iconIn } from '../../packs/mine'
import { artSet, artTone } from '../../packs/packs'
import { usePack } from '../../packs/usePack'
import { desk, globalStyle, photoAt, picks } from '../../customize/store'
import { styleVars, tileAttrs } from '../../customize/styleModel'

const APPS: [string, IconName][] = [
  ['worldbook', 'book'], ['prompts', 'bulb'], ['character', 'edit'], ['persona', 'user'], ['store', 'bag'], ['games', 'gamepad'], ['music', 'music'], ['beautify', 'sparkle'], ['settings', 'gear'], ['space', 'star'],
]
const DOCK: [string, IconName][] = [['chat', 'chat'], ['sms', 'sms'], ['space', 'star'], ['his-phone', 'phone']]
const { deskPack, paper } = usePack()
const { t } = useI18n()
const vars = computed(() => styleVars({ ...globalStyle }))
const plain = computed(() => !Object.keys(vars.value).length)
const draw = ([id, icon]: [string, IconName]) => ({ id, icon, ...iconIn(picks.home, id) })
const apps = computed(() => APPS.slice(0, desk.cols * 2).map(draw))
const dock = computed(() => DOCK.map(draw))
const photo = computed(() => photoAt('home'))
const size = computed(() => ({
  '--tile': `${desk.iconSize * 0.72}px`, '--space': `${desk.gap * 0.72}px`, gridTemplateColumns: `repeat(${desk.cols}, minmax(0, 1fr))`,
}))
</script>

<template>
  <div class="hero" :class="{ paper }" :data-look="deskPack" role="img" :aria-label="t('shell.studio.preview')" :style="photo ? { backgroundImage: `url(&quot;${photo}&quot;)` } : undefined">
    <div class="icons" :style="size">
      <span v-for="a in apps" :key="a.id" class="ic">
        <span class="tile" :class="{ pic: a.art && plain }" v-bind="tileAttrs(globalStyle, artTone(a.art), !!a.art)" :style="vars">
          <img v-if="a.img || a.art" :class="{ own: a.img }" :src="a.img || a.art" :data-art-set="artSet(a.art)" alt=""><Icon v-else :name="a.line || a.icon" :size="Math.round(desk.iconSize * 0.33)" />
        </span>
        <span v-if="desk.labels" class="lbl" />
      </span>
    </div>
    <div v-if="desk.dock" class="dock">
      <span v-for="a in dock" :key="a.id" class="spot"><img v-if="a.img || a.art" :class="{ own: a.img }" :src="a.img || a.art" :data-art-set="artSet(a.art)" alt=""><Icon v-else :name="a.line || a.icon" :size="16" /></span>
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .hero {
    position: sticky; top: 0; z-index: 3; flex: none; padding: 16px 14px 12px; overflow: hidden; display: flex; flex-direction: column; gap: 12px;
    border: 1px solid var(--ghost-border); border-radius: 22px; background: var(--wallpaper) center / cover; color: var(--text); text-shadow: none;
  }
  .paper { background: var(--pack-paper); }
  .icons { width: min(100%, 420px); align-self: center; display: grid; row-gap: var(--space); }
  .ic { display: flex; flex-direction: column; align-items: center; gap: 5px; }
  .tile {
    width: var(--tile); max-width: 100%; aspect-ratio: 1; display: grid; place-items: center; border-radius: calc(var(--it-radius, var(--radius-icon)) * 0.72); color: var(--it-color, inherit);
    border: var(--it-bw, 1px) solid var(--it-bc, var(--glass-border)); background: var(--it-bg, var(--icon-bg)); box-shadow: var(--it-shadow, var(--icon-shadow));
  }
  .tile img { display: block; width: 100%; height: 100%; }
  .tile.pic { border-color: transparent; background: var(--art-plate, none); box-shadow: none; }
  .tile.pic[data-tone] { background: var(--plate); }
  .lbl { width: 26px; height: 3px; border-radius: 2px; background: rgb(var(--ink-rgb) / 0.5); }
  .dock { width: min(100%, 300px); height: 38px; align-self: center; display: flex; align-items: center; justify-content: space-evenly; border: 1px solid var(--glass-border); border-radius: 16px; background: var(--glass-bg); }
  .spot { width: 26px; height: 26px; display: grid; place-items: center; }
  .spot img { width: 100%; height: 100%; }
  .hero .own { border-radius: inherit; object-fit: cover; }
  .spot .own { border-radius: 8px; }
  /* 矮螢幕：預覽跟著捲走；再矮就不放。 */
  @container phone (max-height: 640px) { .hero { position: relative; } }
  @container phone (max-height: 520px) { .hero { display: none; } }
}
</style>
