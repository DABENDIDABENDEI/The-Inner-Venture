<script setup lang="ts">
// 「對話設置」這一段：裝扮、世界書、提示詞、和其他 App 的關聯。一對一和群聊共用，各自多的放在 slot。
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import type { ChatLink, LinkChoices } from '@/core/links'
import { BottomSheet, ChoiceSheet } from '@/ui'
import type { Options } from '../composables/useChatSettings'
import type { ContactPatch } from '../types'
import BookShelf from './BookShelf.vue'
import InfoRow from './InfoRow.vue'
import InfoSection from './InfoSection.vue'
import LampGrid from './LampGrid.vue'

const props = defineProps<{ id: string; options: Options; presetId: string; agent: boolean; links: ChatLink[]; choices: LinkChoices }>()
const emit = defineEmits<{ save: [patch: ContactPatch] }>()
const { t } = useI18n()
const router = useRouter()
const presets = computed(() => [{ id: '', label: t('chat.settings.follow') }, ...props.options.presets])
// 選過的那組被刪掉時，實際上就是跟著目前的。
const presetName = computed(() => (props.options.presets.length ? (presets.value.find((p) => p.id === props.presetId) ?? presets.value[0])?.label : undefined))
const groups = computed(() => (['knows', 'actions'] as const).map((kind) => {
  const items = props.links.filter((l) => l.kind === kind)
  return { kind, items, on: items.filter((l) => l.on).length }
}).filter((g) => g.items.length))
const presetOpen = ref(false)
const shelf = ref(false)
const picked = ref('')
const active = computed(() => groups.value.find((g) => g.kind === picked.value))
const lamps = computed({ get: () => !!active.value, set: (open) => { if (!open) picked.value = '' } })
const toggle = (key: string, on: boolean): void => emit('save', { links: { ...props.choices, [key]: on } })
</script>

<template>
  <InfoSection no="02" :title="t('chat.settings.preferences')">
    <InfoRow icon="palette" data-open="look" :label="t('chat.look.title')" @click="router.push(featureRoute('chat', 'look', { id }))" />
    <InfoRow v-if="isUsable('worldbook')" icon="list" data-open="books" :label="t('chat.settings.bookLabel')" :value="t('chat.settings.bookCount', { n: options.books.filter((b) => b.on).length })" @click="shelf = true" />
    <InfoRow v-if="presetName" icon="bulb" data-set="preset" :label="t('chat.settings.presetShort')" :value="presetName" @click="presetOpen = true" />
    <InfoRow v-for="g in groups" :key="g.kind" :icon="g.kind === 'knows' ? 'eye' : 'sparkle'" :data-open="g.kind" :label="t(`chat.settings.${g.kind}`)" :value="`${g.on} / ${g.items.length}`" @click="picked = g.kind" />
    <InfoRow icon="bolt" data-open="agent" :label="t('chat.agent.title')" :value="t(`chat.agent.${agent ? 'on' : 'off'}`)" @click="router.push(featureRoute('chat', 'agent', { id }))" />
    <slot />
    <InfoRow v-if="isUsable('prompts')" icon="search" data-quick="prompts" :label="t('chat.settings.quick.prompts')" @click="router.push(featureRoute('prompts', 'preview', { chat: id }))" />
  </InfoSection>
  <BottomSheet v-model:open="shelf" :title="t('chat.settings.books')"><BookShelf :books="options.books" /></BottomSheet>
  <BottomSheet v-model:open="lamps" :title="active && t(`chat.settings.${active.kind}`)">
    <LampGrid v-if="active" :items="active.items" :label="t(`chat.settings.${active.kind}`)" @toggle="toggle" />
  </BottomSheet>
  <ChoiceSheet v-model:open="presetOpen" :model-value="presetId" :title="t('chat.settings.preset')" :options="presets" @update:model-value="emit('save', { presetId: $event })" />
</template>
