<script setup lang="ts">
// 展示一套美化包：桌面在最前面，聊天和其他 App 從後面探出來。給應用商城用。
import MiniPhone from './MiniPhone.vue'
import { PACK_PLACES, type PackId } from './packs'

defineProps<{ pack: PackId }>()
</script>

<template>
  <span class="stage" :data-look="pack">
    <span v-for="p in PACK_PLACES" :key="p" class="phone" :class="`at-${p}`"><MiniPhone :place="p" :pack="pack" /></span>
  </span>
</template>

<style scoped>
@layer components {
  .stage { position: relative; width: 100%; height: 172px; display: block; overflow: hidden; border: 1px solid var(--row-border); border-radius: 22px; background: var(--accent-soft); }
  .phone { position: absolute; left: 50%; top: 20px; width: 84px; height: 132px; transition: transform 0.25s ease; }
  .at-home { z-index: 1; transform: translateX(-50%); filter: drop-shadow(0 6px 10px rgb(var(--shadow-rgb) / 26%)); }
  .at-chat { transform: translateX(-98%) translateY(12px) rotate(-8deg) scale(0.88); }
  .at-apps { transform: translateX(-2%) translateY(12px) rotate(8deg) scale(0.88); }
  .stage:hover .at-chat { transform: translateX(-104%) translateY(10px) rotate(-11deg) scale(0.88); }
  .stage:hover .at-apps { transform: translateX(4%) translateY(10px) rotate(11deg) scale(0.88); }
}
</style>
