<script setup lang="ts">
// 聊天氣泡。role：char＝角色、user＝自己、system＝系統小字。meta 是時間、已讀這類小字。
withDefaults(defineProps<{ role?: 'char' | 'user' | 'system'; state?: 'sent' | 'sending' | 'error'; meta?: string }>(), {
  role: 'char', state: 'sent',
})
</script>

<template>
  <div class="wrap" :class="role">
    <div data-part="bubble" :data-role="role" :data-state="state" class="bubble"><slot /></div>
    <span v-if="meta" class="meta">{{ meta }}</span>
  </div>
</template>

<style scoped>
@layer components {
  .wrap { display: flex; flex-direction: column; gap: 4px; max-width: min(78%, 38em); align-self: flex-start; }
  .wrap.user { align-self: flex-end; align-items: flex-end; }
  .wrap.system { align-self: center; max-width: 90%; }
  .bubble {
    padding: 10px 15px; font-size: 15px; line-height: 1.65; word-break: break-word; white-space: pre-wrap;
    border: 1px solid var(--bubble-border); border-radius: var(--radius-bubble) var(--radius-bubble) var(--radius-bubble) 4px;
    background: var(--bubble-bg); box-shadow: var(--bubble-glow);
  }
  .user .bubble {
    border-radius: var(--radius-bubble) var(--radius-bubble) 4px var(--radius-bubble);
    background: var(--bubble-user-bg); color: var(--bubble-user-text); text-shadow: none;
  }
  .system .bubble { border: 0; background: none; box-shadow: none; padding: 2px 0; font-size: 12px; opacity: 0.94; text-align: center; }
  .bubble[data-state='error'] { border-color: var(--danger); border-style: dashed; }
  .bubble[data-state='sending'] { opacity: 0.6; }
  .meta { font-size: 12px; opacity: 0.92; padding: 0 4px; }
}
</style>
