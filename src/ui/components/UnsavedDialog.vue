<script setup lang="ts">
// 「還沒保存」的提醒：保存、不保存、繼續編輯。抽屜（BottomSheet）和整頁編輯（useLeaveGuard）共用。
import { useI18n } from '@/core/i18n'
import ModalDialog from './ModalDialog.vue'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ saveText?: string }>()
const emit = defineEmits<{ save: []; discard: [] }>()
const { t } = useI18n()
</script>

<template>
  <ModalDialog
    v-model:open="open" :title="t('common.unsaved')" :message="t('common.unsavedHint')" :confirm-text="saveText ?? t('common.save')"
    :extra-text="t('common.discard')" :cancel-text="t('common.keepEditing')" @confirm="emit('save')" @extra="emit('discard')"
  />
</template>
