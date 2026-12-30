<script setup lang="ts">
// 幫收藏夾取名字：新建和重新命名共用。
import { ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, TextField } from '@/ui'
const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ title: string; value?: string }>()
const emit = defineEmits<{ save: [name: string] }>()
const { t } = useI18n()
const name = ref('')
watch(open, (on) => { if (on) name.value = props.value ?? '' }, { immediate: true })
function save(): void {
  if (!name.value.trim()) return
  open.value = false
  emit('save', name.value.trim())
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="title">
    <form id="music-name" @submit.prevent="save"><TextField v-model="name" :label="t('music.collection.name')" /></form>
    <template #actions><GlassButton block type="submit" form="music-name" :disabled="!name.trim()">{{ t('common.save') }}</GlassButton></template>
  </BottomSheet>
</template>
