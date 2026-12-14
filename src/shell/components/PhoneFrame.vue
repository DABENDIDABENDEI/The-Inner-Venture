<script setup lang="ts">
// 手機外框。窄螢幕時就是整個畫面；寬螢幕（電腦版）時在中間顯示一支手機，四周是可以換的背景。
// transform 讓裡面 position: fixed 的抽屜、彈窗都限制在手機框內。
defineProps<{ fill?: boolean }>()
</script>

<template>
  <div class="stage" :class="{ fill }">
    <div class="phone" data-part="phone">
      <slot />
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .stage { height: 100%; width: 100%; padding-inline: var(--safe-left) var(--safe-right); }
  .phone { position: relative; height: 100%; width: 100%; overflow: hidden; transform: translateZ(0); container: phone / size; }
  @media (min-width: 600px) and (min-height: 500px) {
    .stage:not(.fill) {
      display: flex; align-items: center; justify-content: center; padding: 24px max(24px, var(--safe-right)) 24px max(24px, var(--safe-left));
      background: var(--desktop-backdrop, radial-gradient(circle at 30% 20%, #2B3A78 0, #0E1433 60%, #070B22 100%));
    }
    .stage:not(.fill) .phone {
      width: clamp(390px, 30vw, 430px); height: min(100%, 932px); border-radius: 44px;
      --screen-top: 40px; /* 讓開圓角 */
      box-shadow: 0 0 0 10px #0A0E24, 0 0 0 11px rgba(200, 215, 255, 0.25), 0 30px 80px rgba(0, 0, 0, 0.5);
    }
  }
}
</style>
