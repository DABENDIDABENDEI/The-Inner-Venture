<script setup lang="ts">
// 廣場的開頭：讓它熱鬧一點，還有幾則正在路上。
import { useI18n } from '@/core/i18n'
import { GlassButton, GlassCard, Icon, showToast } from '@/ui'
import { busy, livenUp } from '../logic/life'

defineProps<{ waiting: number }>()
const { t } = useI18n()
async function go(): Promise<void> {
  try {
    await livenUp()
    showToast(t('space.square.came'))
  } catch (err) {
    console.warn('[space] square failed', err)
    showToast(t('space.noPassers'), 'error')
  }
}
</script>

<template>
  <GlassCard radius="card" pad="12px 14px" class="bar">
    <span class="orbs" aria-hidden="true"><i /><i /><i /></span>
    <span class="main"><span class="title">{{ t('space.square.title') }}</span><span class="note" role="status">{{ busy.square ? t('space.square.busy') : waiting ? t('space.square.waiting', { n: waiting }) : t('space.square.quiet') }}</span></span>
    <GlassButton size="sm" data-act="liven" :disabled="busy.square" @click="go"><Icon name="sparkle" :size="15" />{{ t('space.square.liven') }}</GlassButton>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .bar { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .title { font-size: 14px; }
  .note { font-size: 12px; line-height: 1.5; opacity: 0.85; }
  .orbs { flex: none; position: relative; width: 38px; height: 38px; }
  i { position: absolute; width: 20px; height: 20px; border-radius: 50%; background: rgb(var(--mint-rgb) / 0.75); animation: drift 5s ease-in-out infinite; }
  i:nth-child(2) { right: 0; top: 5px; width: 16px; height: 16px; background: rgb(var(--rose-rgb) / 0.75); animation-delay: -1.6s; }
  i:nth-child(3) { left: 10px; bottom: 0; width: 17px; height: 17px; background: rgb(var(--lemon-rgb) / 0.75); animation-delay: -3.2s; }
  @keyframes drift { 50% { transform: translateY(-4px); } }
  @media (prefers-reduced-motion: reduce) { i { animation: none; } }
}
</style>
