<script setup lang="ts">
// 一支小手機的示意圖：這個地方（桌面、聊天、其他 App）用這一套時大概的樣子。
import { computed } from 'vue'
import { Icon, type IconName } from '@/ui'
import { iconFrom, iconIn, type PackIcons } from './mine'
import { artSet, artTone, type PackId, type PackPlace } from './packs'

/** art：圖示用哪一套的圖；桌面只換圖示時和 pack 不同。draft：製作中、還沒存的那一套。 */
const props = defineProps<{ place: PackPlace; pack: PackId; art?: PackId; photo?: string; draft?: { vars: Record<string, string>; icons: PackIcons } }>()
const APPS: [string, IconName][] = [['worldbook', 'book'], ['music', 'music'], ['chat', 'chat'], ['space', 'star'], ['games', 'gamepad'], ['settings', 'gear']]
const icons = computed(() => APPS.map(([id, icon]) => ({ id, icon, ...(props.draft ? iconFrom(props.draft.icons[id]) : iconIn(props.art ?? props.pack, id)) })))
const css = computed(() => ({ ...props.draft?.vars, ...(props.photo ? { backgroundImage: `url("${props.photo}")` } : {}) }))
</script>

<template>
  <span class="mini" :class="[place, { shot: photo }]" :data-look="pack" :style="css" aria-hidden="true">
    <span v-if="photo && pack !== 'glass'" class="veil" />
    <template v-if="place === 'home'">
      <span class="clock">10:04</span>
      <span class="icons">
        <span v-for="a in icons" :key="a.id" class="ic" :class="{ art: a.art }" :data-tone="artTone(a.art)">
          <img v-if="a.img || a.art" :class="{ own: a.img }" :src="a.img || a.art" :data-art-set="artSet(a.art)" alt=""><Icon v-else :name="a.line || a.icon" :size="12" />
        </span>
      </span>
      <span class="dock"><i /><i /><i /></span>
    </template>
    <template v-else-if="place === 'chat'">
      <span class="top"><i class="face" /><i class="line" /></span>
      <span class="say"><i class="face" /><i class="bubble" /></span>
      <span class="say me"><i class="bubble" /><i class="face" /></span>
      <span class="say"><i class="face" /><i class="bubble long" /></span>
      <span class="field" />
    </template>
    <template v-else>
      <span class="top mid"><i class="line" /></span>
      <span v-for="n in 3" :key="n" class="card"><i class="dot" /><i class="line" /><i v-if="n === 1" class="pill" /></span>
    </template>
  </span>
</template>

<style scoped>
@layer components {
  .mini {
    position: relative; isolation: isolate; width: 100%; height: 100%; padding: 9px 8px 8px; display: flex; flex-direction: column; gap: 6px; overflow: hidden;
    border: 1px solid var(--ghost-border); border-radius: 16px; background: var(--pack-paper, var(--wallpaper)) center / cover; color: var(--text); text-shadow: none;
  }
  .veil { position: absolute; inset: 0; z-index: -1; background: var(--pack-paper); opacity: var(--paper-veil, 0.86); }
  .clock { text-align: center; font-size: 17px; line-height: 1.1; font-weight: var(--weight-light); }
  .icons { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }
  .ic { position: relative; min-width: 0; overflow: hidden; aspect-ratio: 1; display: grid; place-items: center; border: 1px solid var(--glass-border); border-radius: 30%; background: var(--icon-bg); }
  .ic.art { border: 0; background: var(--art-plate, none); }
  .ic[data-tone] { background: var(--plate); }
  .ic img { display: block; width: 100%; height: 100%; }
  .ic .own { position: absolute; inset: 0; object-fit: cover; }
  .dock { margin-top: auto; height: 16px; display: flex; align-items: center; justify-content: space-evenly; border: 1px solid var(--glass-border); border-radius: 8px; background: var(--glass-bg); }
  .dock i { width: 7px; height: 7px; border-radius: 3px; background: currentcolor; opacity: 0.7; }
  .top { display: flex; align-items: center; gap: 4px; margin-bottom: 1px; }
  .mid { justify-content: center; }
  .line { width: 44%; height: 4px; border-radius: 2px; background: currentcolor; opacity: 0.55; }
  .face { flex: none; width: 13px; height: 13px; border-radius: 50%; background: var(--accent); }
  .say { display: flex; align-items: center; gap: 4px; }
  .bubble { width: 48%; height: 15px; border-radius: 7px; background: var(--bubble-bg); border: 1px solid var(--bubble-border); }
  .long { width: 64%; }
  .me { justify-content: flex-end; }
  .me .bubble { background: var(--bubble-user-bg); border-color: transparent; }
  .me .face { opacity: 0.5; }
  .field { margin-top: auto; height: 13px; border-radius: 7px; border: 1px solid var(--ghost-border); background: var(--row-bg); }
  .card { height: 22px; padding: 0 6px; display: flex; align-items: center; gap: 5px; border: 1px solid var(--row-border); border-radius: 8px; background: var(--row-bg); }
  .dot { flex: none; width: 9px; height: 9px; border-radius: 4px; background: var(--accent); }
  .pill { margin-left: auto; width: 13px; height: 8px; border-radius: 4px; background: var(--pill-bg); }
}
</style>
