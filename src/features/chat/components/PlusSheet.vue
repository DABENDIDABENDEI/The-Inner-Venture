<script setup lang="ts">
// 從「＋」打開功能自己的抽屜（紅包禮物）。關上以後留著，下次打開不用再載入。
import { computed, defineAsyncComponent, shallowRef, watch } from 'vue'
import type { ChatLinkContext, ShareCard, TalkPerson } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { plusSheets } from '@/core/links'
import { showToast } from '@/ui'

/** 正在用哪一種；空的，或不是抽屜的那幾種，就是沒打開。 */
const source = defineModel<string>('source', { required: true })
defineProps<{ context: ChatLinkContext; people: TalkPerson[]; group: boolean }>()
const emit = defineEmits<{ send: [card: ShareCard] }>()
const { t } = useI18n()
const def = computed(() => plusSheets().find((s) => s.key === source.value))
const sheet = shallowRef()
const TRIES = 3
/** 一直載不到就提示並關上，再點一次會重新載入。 */
function giveUp(): void {
  sheet.value = undefined
  source.value = ''
  showToast(t('common.loadFailed'), 'error')
}
watch(def, (now) => {
  if (!now) return
  sheet.value = defineAsyncComponent({
    loader: async () => (await now.component()).default,
    onError: (_err, retry, fail, tries) => { if (tries < TRIES) setTimeout(retry, 600 * tries); else { giveUp(); fail() } },
  })
})
const open = computed({ get: () => !!def.value, set: (v) => { if (!v) source.value = '' } })
</script>

<template>
  <component :is="sheet" v-if="sheet" v-model:open="open" :context="context" :people="people" :group="group" @send="emit('send', $event)" />
</template>
