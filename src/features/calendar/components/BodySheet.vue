<script setup lang="ts">
// 記錄某一天的流量、痛經和症狀。流量只有標記為經期的日子才有。
import { computed, reactive, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, useDraft } from '@/ui'
import { LEVELS, SIGNS, type Body, type Level } from '../logic/body'
import ChipPick from './ChipPick.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ body?: Body; bleeding: boolean; day: string }>()
const emit = defineEmits<{ save: [Body] }>()
const { t } = useI18n()
const form = reactive<Body>({})
const { dirty, mark } = useDraft(() => ({ ...form, signs: [...form.signs ?? []].sort() }))
watch(open, (on) => {
  if (!on) return
  Object.assign(form, { flow: undefined, pain: undefined, signs: [] }, JSON.parse(JSON.stringify(props.body ?? {})))
  mark()
}, { immediate: true })
const levels = (kind: 'flow' | 'pain') => computed(() => LEVELS.map((v) => ({ v, label: t(`calendar.body.${kind}Levels.${v}`) })))
const [flows, pains] = [levels('flow'), levels('pain')]
const signs = computed(() => SIGNS.map((v) => ({ v, label: t(`calendar.body.signs.${v}`) })))
const one = (v?: Level): Level[] => (v ? [v] : [])

function save(): void {
  emit('save', JSON.parse(JSON.stringify(form)) as Body)
  open.value = false
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('calendar.body.titleOf', { day })" :dirty="dirty" @save="save">
    <div class="form" data-part="body-sheet">
      <ChipPick v-if="bleeding" :label="t('calendar.body.flow')" :options="flows" :picked="one(form.flow)" clearable @change="form.flow = $event[0]" />
      <ChipPick :label="t('calendar.body.pain')" :options="pains" :picked="one(form.pain)" clearable @change="form.pain = $event[0]" />
      <ChipPick :label="t('calendar.body.signsLabel')" :options="signs" :picked="form.signs ?? []" multiple @change="form.signs = $event" />
    </div>
    <template #actions><GlassButton block :disabled="!dirty" @click="save">{{ t('common.save') }}</GlassButton></template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 16px; padding-bottom: 4px; }
}
</style>
