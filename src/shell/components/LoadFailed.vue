<script setup lang="ts">
// 畫面或組件的檔案載不到。瀏覽器會記住失敗的檔案，重新整理才會真的再抓一次。
import { ErrorState, showToast } from '@/ui'
import { useI18n } from '@/core/i18n'
import { tryAgain } from '../router/recover'

const { t } = useI18n()
async function again(): Promise<void> {
  if (!await tryAgain()) showToast(t('common.loadFailed'), 'error')
}
</script>

<template>
  <ErrorState :text="t('common.loadFailed')" @retry="again" />
</template>
