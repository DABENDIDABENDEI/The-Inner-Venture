<script setup lang="ts">
// variant：pill＝實心亮色（主要動作）、ghost＝描邊（次要）、round＝圓形圖示按鈕
withDefaults(defineProps<{ variant?: 'pill' | 'ghost' | 'round'; size?: 'sm' | 'md' | 'lg'; block?: boolean; type?: 'button' | 'submit' }>(), {
  variant: 'pill', size: 'md', block: false, type: 'button',
})
</script>

<template>
  <button :type="type" data-part="button" :data-state="variant" class="btn" :class="[variant, size, { block }]">
    <slot />
  </button>
</template>

<style scoped>
@layer components {
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    font-weight: var(--weight-regular); white-space: nowrap; border-radius: var(--radius-pill);
    transition: transform 0.12s ease, opacity 0.12s ease;
  }
  .btn:active { transform: scale(0.97); }
  .btn:disabled { opacity: 0.5; pointer-events: none; }
  .block { width: 100%; }
  .sm { height: 34px; padding: 0 16px; font-size: 12px; }
  .md { height: 40px; padding: 0 18px; font-size: 13px; }
  .lg { height: 48px; padding: 0 24px; font-size: 15px; }
  .pill { background: var(--pill-bg); color: var(--pill-text); text-shadow: none; box-shadow: var(--pill-glow); }
  .ghost { border: 1px solid var(--ghost-border); background: var(--ghost-bg); }
  .round {
    width: var(--tap-size); height: var(--tap-size); padding: 0; flex: none;
    border: 1px solid var(--glass-border); background: var(--round-btn-bg); box-shadow: 0 0 10px var(--hairline);
  }
  @media (hover: hover) {
    .btn:hover { opacity: 0.9; }
  }
}
</style>
