<script setup lang="ts">
// 頂欄右上的日夜切換（月亮／太陽），設計稿各 App 都有。
import { resolvedTheme, setThemeMode } from '@/core/theme'
import { useI18n } from '@/core/i18n'
import GlassButton from './GlassButton.vue'
import Icon from './Icon.vue'

const { t } = useI18n()
</script>

<template>
  <GlassButton
    variant="round" :aria-label="resolvedTheme === 'dark' ? t('common.themeDay') : t('common.themeNight')"
    @click="setThemeMode(resolvedTheme === 'dark' ? 'light' : 'dark')"
  >
    <Icon :name="resolvedTheme === 'dark' ? 'sun' : 'moon'" />
  </GlassButton>
</template>
