<script setup lang="ts">
// 輕提示和訊息橫幅。橫幅可以點，也可以往上推掉。
import { useRouter } from 'vue-router'
import { dropToast, toasts, type ToastItem } from '../toast'
import AvatarBlob from './AvatarBlob.vue'

const router = useRouter()
let startY = 0
function open({ id, from }: ToastItem): void {
  dropToast(id)
  if (from?.to) void router.push(from.to)
}
const up = (e: PointerEvent, id: number): void => { if (startY - e.clientY > 24) dropToast(id) }
</script>

<template>
  <div class="host" data-part="toast-host" aria-live="polite">
    <TransitionGroup name="toast">
      <template v-for="item in toasts" :key="item.id">
        <button v-if="item.from" type="button" data-part="message-banner" class="banner" @click="open(item)" @pointerdown="startY = $event.clientY" @pointerup="up($event, item.id)">
          <AvatarBlob :seed="item.from.seed" :asset-id="item.from.avatarId" :size="38" shape="round" />
          <span class="words"><b>{{ item.from.name }}</b><span class="text">{{ item.text }}</span></span>
        </button>
        <div v-else data-part="toast" :data-state="item.tone" class="toast">{{ item.text }}</div>
      </template>
    </TransitionGroup>
  </div>
</template>

<style scoped>
@layer components {
  .host { position: fixed; z-index: 80; left: 0; right: 0; top: calc(56px + var(--safe-top)); display: flex; flex-direction: column; align-items: center; gap: 8px; pointer-events: none; }
  .host:has(.banner) { top: calc(10px + var(--safe-top)); }
  /* 上面正在顯示重要的數字時，輕提示改放下面（畫面加 data-toasts="low"）。 */
  body:has([data-toasts='low']) .host:not(:has(.banner)) { top: auto; bottom: calc(94px + var(--safe-bottom)); }
  .toast {
    max-width: 86%; padding: 10px 18px; border-radius: 20px; font-size: 13px; line-height: 1.5;
    border: 1px solid var(--glass-border); background: var(--glass-solid); box-shadow: var(--glass-shadow);
  }
  .toast[data-state='error'] { border-color: var(--danger); }
  .banner {
    pointer-events: auto; touch-action: none; width: min(100% - 20px, 420px); padding: 11px 14px; display: flex; align-items: center; gap: 12px; text-align: start; color: var(--text);
    border: 1px solid var(--glass-border); border-radius: 22px; background: var(--glass-solid); box-shadow: 0 10px 28px -10px rgb(var(--shadow-rgb) / 0.45);
  }
  .banner :deep([data-part='avatar']) { border: 0; box-shadow: none; }
  .words { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .words b { font-size: 14px; font-weight: 600; }
  .text { font-size: 13.5px; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .toast-enter-active, .toast-leave-active { transition: opacity 0.2s ease, transform 0.28s cubic-bezier(.2, .9, .3, 1.1); }
  .toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(-8px); }
  .banner.toast-enter-from, .banner.toast-leave-to { transform: translateY(-110%); }
}
</style>
