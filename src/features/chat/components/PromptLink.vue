<script setup lang="ts">
// 「改這段提示詞」：帶去提示詞 App 打開這一段，返回時回到這段對話的設定。
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'

defineProps<{ text: string; chatId: string }>()
const { t } = useI18n()
</script>

<template>
  <RouterLink v-if="isUsable('prompts')" class="link" :to="featureRoute('prompts', 'texts', { key: text, chat: chatId })"><Icon name="edit" :size="15" />{{ t('chat.editPrompt') }}</RouterLink>
</template>

<style scoped>
@layer features {
  .link { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 4px; color: inherit; font-size: 13px; text-decoration: none; }
  .link:hover { text-decoration: underline; }
}
</style>
