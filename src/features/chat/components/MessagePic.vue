<script setup lang="ts">
// 訊息裡的圖片縮圖。
import { useAssetUrl } from '@/core/assets'
import { useI18n } from '@/core/i18n'

const props = defineProps<{ id?: string }>()
const { t } = useI18n()
const url = useAssetUrl(() => props.id)
</script>

<template><img v-if="url" :src="url" :alt="t('chat.image')" loading="lazy" decoding="async"></template>
