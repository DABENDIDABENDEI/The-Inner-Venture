<script setup lang="ts">
// 桌面美化頁上方的小預覽：目前主題的底色、時間、一排排用全局樣式畫的圖示。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { resolvedTheme } from '@/core/theme'
import { useNow } from '../../composables/useNow'
import { artOf } from '../../packs/packs'
import { usePack } from '../../packs/usePack'
import { desk, globalStyle, homePack, wallpaper } from '../../customize/store'
import { styleVars } from '../../customize/styleModel'

const APPS = ['worldbook', 'prompts', 'character', 'persona', 'store', 'games', 'music', 'beautify', 'settings', 'chat']
const { deskPack, paper } = usePack()
const { t } = useI18n()
const now = useNow()
const time = computed(() => `${String(now.value.getHours()).padStart(2, '0')}:${String(now.value.getMinutes()).padStart(2, '0')}`)
const vars = computed(() => styleVars({ ...globalStyle }))
const photo = computed(() => (resolvedTheme.value === 'dark' ? wallpaper.night : wallpaper.day))
const name = computed(() => t(resolvedTheme.value === 'dark' ? 'shell.settings.themeDark' : 'shell.settings.themeLight'))
</script>

<template>
  <div class="hero" :class="{ paper }" :data-look="deskPack" role="img" :aria-label="t('shell.studio.preview')" :style="photo ? { backgroundImage: `url(&quot;${photo}&quot;)` } : undefined">
    <span class="beam" aria-hidden="true" />
    <div class="txt">
      <span class="kicker">{{ t('shell.studio.previewOf', { name }) }}</span>
      <span class="time">{{ time }}</span>
      <span class="serif tag">{{ t(resolvedTheme === 'dark' ? 'shell.home.taglineNight' : 'shell.home.taglineDay') }}</span>
    </div>
    <div class="icons" :style="{ gridTemplateColumns: `repeat(${desk.cols}, minmax(0, 1fr))` }">
      <span v-for="i in desk.cols * 2" :key="i" class="ic">
        <img v-if="artOf(homePack, `app:${APPS[i - 1]}`)" :src="artOf(homePack, `app:${APPS[i - 1]}`)" :data-art-set="homePack" alt="" class="pic">
        <span v-else class="tile" :style="vars" />
        <span v-if="desk.labels" class="lbl" />
      </span>
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .hero {
    margin-top: 12px; height: 168px; flex: none; padding: 14px 18px; position: relative; overflow: hidden; display: flex; align-items: center; gap: 18px;
    border: 1px solid var(--glass-border); border-radius: 28px; background: var(--wallpaper) center / cover; box-shadow: var(--glass-shadow);
  }
  .paper { border-color: var(--ghost-border); background: var(--pack-paper); text-shadow: none; }
  .paper .beam { display: none; }
  .pic { width: 100%; max-width: 32px; padding: 1px; border-radius: 9px; background: var(--art-plate, none); }
  .beam { position: absolute; left: 52%; top: -40%; width: 40px; height: 180%; transform: rotate(24deg); background: linear-gradient(180deg, var(--wallpaper-beam), transparent 85%); filter: blur(12px); opacity: 0.6; }
  .txt { position: relative; display: flex; flex-direction: column; }
  .kicker { font-size: 10px; letter-spacing: 2px; opacity: 0.8; }
  .time { font-size: 46px; font-weight: var(--weight-thin); line-height: 1.1; text-shadow: var(--text-glow); }
  .tag { font-size: 14px; opacity: 0.85; }
  .icons { position: relative; flex: 1; display: grid; gap: 8px 6px; }
  .ic { display: flex; flex-direction: column; align-items: center; gap: 3px; }
  .tile {
    width: 100%; max-width: 30px; aspect-ratio: 1; border-radius: calc(var(--it-radius, var(--radius-icon)) * 0.5);
    border: var(--it-bw, 1px) solid var(--it-bc, var(--glass-border)); background: var(--it-bg, var(--icon-bg)); box-shadow: var(--it-shadow, var(--icon-shadow));
  }
  .lbl { width: 70%; height: 3px; border-radius: 2px; background: rgb(var(--ink-rgb) / 0.5); }
}
</style>
