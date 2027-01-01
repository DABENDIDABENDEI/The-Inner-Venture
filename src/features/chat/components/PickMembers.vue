<script setup lang="ts">
// 選成員：發起群聊和添加成員共用。發起群聊時可以順便取名。
import { ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { PeopleSheet, TextField } from '@/ui'
import { MOST } from '../logic/group'

const open = defineModel<boolean>('open', { required: true })
/** inside：已經在群裡的，不能取消；least：至少要新選幾位；naming：發起群聊。 */
withDefaults(defineProps<{ inside?: string[]; least?: number; naming?: boolean; busy?: boolean }>(), { inside: () => [], least: 1 })
const emit = defineEmits<{ done: [ids: string[], name: string] }>()
const { t } = useI18n()
const name = ref('')
watch(open, (on) => { if (on) name.value = '' })
const doneText = (n: number): string => t('chat.group.done', { n })
</script>

<template>
  <PeopleSheet
    v-model:open="open" :title="t(naming ? 'chat.group.start' : 'chat.group.add')" :inside="inside" :least="least" :most="MOST" :busy="busy" :done-text="doneText"
    @done="emit('done', $event, name.trim())"
  >
    <TextField v-if="naming" v-model="name" :label="t('chat.group.name')" :placeholder="t('chat.group.nameAsk')" />
  </PeopleSheet>
</template>
