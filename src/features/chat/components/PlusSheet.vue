<script setup lang="ts">
// 從「＋」打開功能自己的抽屜（紅包禮物）。關上以後留著，下次打開不用再載入。
import { computed, defineAsyncComponent, shallowRef, watch } from 'vue'
import type { ChatLinkContext, ShareCard, TalkPerson } from '@/core/feature'
import { plusSheets } from '@/core/links'

/** 正在用哪一種；空的，或不是抽屜的那幾種，就是沒打開。 */
const source = defineModel<string>('source', { required: true })
defineProps<{ context: ChatLinkContext; people: TalkPerson[]; group: boolean }>()
const emit = defineEmits<{ send: [card: ShareCard] }>()
const def = computed(() => plusSheets().find((s) => s.key === source.value))
const sheet = shallowRef()
watch(def, (now) => { if (now) sheet.value = defineAsyncComponent(async () => (await now.component()).default) })
const open = computed({ get: () => !!def.value, set: (v) => { if (!v) source.value = '' } })
</script>

<template>
  <component :is="sheet" v-if="sheet" v-model:open="open" :context="context" :people="people" :group="group" @send="emit('send', $event)" />
</template>
