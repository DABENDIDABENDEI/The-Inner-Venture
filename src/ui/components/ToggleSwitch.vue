<script setup lang="ts">
const model = defineModel<boolean>({ required: true })
defineProps<{ label: string; disabled?: boolean }>()
</script>

<template>
  <button
    type="button" role="switch" data-part="switch" :data-state="model ? 'on' : 'off'"
    :aria-checked="model" :aria-label="label" :disabled="disabled" class="switch" @click="model = !model"
  >
    <span class="knob" />
  </button>
</template>

<style scoped>
@layer components {
  .switch {
    position: relative; width: 50px; height: 30px; flex: none; border-radius: 15px;
    border: 1px solid var(--ghost-border); background: var(--ghost-bg);
  }
  .switch[data-state='on'] { background: var(--accent-soft); box-shadow: 0 0 12px var(--accent-soft); }
  [data-screen][data-feature] .switch[data-state='on'] {
    background: var(--switch-on); border-color: transparent; box-shadow: none;
  }
  [data-screen][data-feature] .switch[data-state='on'] .knob { background: var(--switch-dot); }
  .switch:disabled { opacity: 0.45; }
  .knob {
    position: absolute; top: 3px; left: 3px; width: 22px; height: 22px; border-radius: 50%;
    background: var(--pill-bg); box-shadow: var(--pill-glow);
  }
  .switch[data-state='on'] .knob { transform: translateX(20px); }
}
</style>
