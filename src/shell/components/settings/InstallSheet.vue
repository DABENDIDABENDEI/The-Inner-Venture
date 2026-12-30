<script setup lang="ts">
// 加到主畫面：能直接裝的給按鈕，不能的照這個瀏覽器列出步驟。iPhone 另外提醒資料是分開的。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { platform, type InstallWay } from '@/core/platform'
import { BottomSheet, GlassButton, Icon, showToast } from '@/ui'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ way: InstallWay }>()
const { t } = useI18n()
const ICON = './icons/icon-192.png'
const steps = computed(() => (props.way === 'ask' || props.way === 'done' ? [] : t(`shell.install.steps.${props.way}`).split('\n')))
async function install(): Promise<void> {
  if (!await platform.install()) return
  showToast(t('shell.install.ok'))
  open.value = false
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('shell.install.title')">
    <div class="install" :data-way="way">
      <img :src="ICON" alt="" class="app">
      <p>{{ t('shell.install.why') }}</p>
      <ol v-if="steps.length">
        <li v-for="(s, i) in steps" :key="s"><b>{{ i + 1 }}</b><span>{{ s }}</span><Icon v-if="way === 'ios' && !i" name="upload" :size="20" /></li>
      </ol>
      <div v-if="way === 'ios'" class="note">
        <p>{{ t('shell.install.data') }}</p>
        <p>{{ t('shell.install.keep') }}</p>
        <RouterLink :to="{ name: 'settings-backup' }">{{ t('shell.install.backup') }}<Icon name="forward" :size="16" /></RouterLink>
      </div>
    </div>
    <template v-if="way === 'ask'" #actions><GlassButton block data-act="install-go" @click="install">{{ t('shell.install.go') }}</GlassButton></template>
  </BottomSheet>
</template>

<style scoped>
@layer components {
  .install { display: grid; gap: 16px; padding-bottom: 8px; font-size: 15px; line-height: 1.65; }
  .app { width: 84px; height: 84px; margin: 0 auto; border-radius: 22px; }
  .install > p { margin: 0; text-align: center; }
  ol { margin: 0; padding: 0; display: grid; list-style: none; }
  li { min-height: 48px; display: flex; align-items: center; gap: 12px; }
  li + li { border-top: 1px solid var(--hairline); }
  li b { flex: none; width: 26px; height: 26px; display: grid; place-items: center; border-radius: 50%; background: var(--accent-soft); color: var(--accent); font-size: 14px; }
  li svg { flex: none; color: var(--accent); }
  .note { display: grid; gap: 6px; padding: 14px 16px 6px; border-radius: 18px; background: var(--ghost-bg); font-size: 13.5px; }
  .note p { margin: 0; }
  .note a { min-height: 44px; display: flex; align-items: center; gap: 4px; color: var(--accent); }
}
</style>
