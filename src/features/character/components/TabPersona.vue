<script setup lang="ts">
// 人設：名字、一句話、標籤、設定、性格、場景。
import { onMounted, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { countTags, listPeople } from '@/core/identity'
import { TagField, TextField } from '@/ui'
import type { CardForm } from '../composables/useCardEditor'

const form = defineModel<CardForm>('form', { required: true })
const { t } = useI18n()
const known = ref<string[]>([])
onMounted(async () => { known.value = countTags(await listPeople().catch(() => [])).map((x) => x.tag) })
</script>

<template>
  <TextField v-model="form.name" :label="t('character.fields.name')" />
  <TextField v-model="form.tagline" :label="t('character.fields.tagline')" />
  <TagField v-model="form.tags" :label="t('character.fields.tags')" :known="known" />
  <TextField v-model="form.description" multiline :rows="6" :label="t('character.fields.description')" :placeholder="t('character.descriptionPh')" />
  <TextField v-model="form.personality" multiline :rows="3" :label="t('character.fields.personality')" />
  <TextField v-model="form.scenario" multiline :rows="2" :label="t('character.fields.scenario')" />
</template>
