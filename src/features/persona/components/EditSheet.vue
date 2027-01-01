<script setup lang="ts">
// 新增、編輯一個身分。標籤可以點用過的；設為目前身分、刪除也在這裡。
import { reactive, ref, watch } from 'vue'
import { loadRepo } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, BottomSheet, GlassButton, Icon, ModalDialog, TagField, TextField, showToast, useDraft } from '@/ui'
import ImagePicker from '@/ui/components/ImagePicker.vue'
import type { PersonaRepo } from '../data/repo'
import type { Persona } from '../types'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ persona?: Persona; known: string[]; active?: boolean; last?: boolean }>()
const emit = defineEmits<{ saved: []; use: [id: string] }>()
const { t } = useI18n()
type Form = Omit<Persona, 'id' | 'tags'> & { id?: string; tags: string[] }
const blank = (): Form => ({ id: undefined, name: '', seed: Math.floor(Math.random() * 6), nickname: '', bio: '', avatarId: undefined, tags: [], pinned: false, at: undefined })
const form = reactive<Form>(blank())
const { dirty, mark } = useDraft(() => form)
const removing = ref(false)
watch(open, (on) => {
  if (!on) return
  Object.assign(form, blank(), props.persona, { tags: [...(props.persona?.tags ?? [])] })
  mark()
}, { immediate: true })

/** 存好了才關；存不進去就留著，寫的東西還在。 */
async function done(work: (r: PersonaRepo) => Promise<unknown>): Promise<void> {
  try { await work(await loadRepo<PersonaRepo>('persona')) } catch { return showToast(t('common.error'), 'error') }
  open.value = false
  emit('saved')
}
async function save(): Promise<void> {
  if (!form.name.trim()) return showToast(t('persona.needName'))
  await done((r) => r.save({ ...form, name: form.name.trim() }))
}
function use(): void {
  open.value = false
  emit('use', props.persona!.id)
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t(persona ? 'persona.edit' : 'persona.new')" :dirty="dirty" @save="save">
    <div class="form">
      <button type="button" class="ava" :aria-label="t('persona.changeColor')" @click="form.seed = (form.seed + 1) % 6"><AvatarBlob :seed="form.seed" :asset-id="form.avatarId" :size="72" shape="round" /></button>
      <ImagePicker v-if="open" v-model="form.avatarId" :label="t('persona.pickAvatar')" />
      <div class="acts">
        <GlassButton variant="ghost" size="sm" data-act="pin" :aria-pressed="!!form.pinned" @click="form.pinned = !form.pinned"><Icon name="star" :size="15" />{{ t(form.pinned ? 'persona.pinned' : 'persona.pin') }}</GlassButton>
        <GlassButton v-if="persona && !active" variant="ghost" size="sm" data-act="use" @click="use">{{ t('persona.use') }}</GlassButton>
        <GlassButton v-if="persona && !last" variant="ghost" size="sm" data-act="remove" @click="removing = true">{{ t('persona.remove') }}</GlassButton>
      </div>
      <TextField v-model="form.name" :label="t('persona.fields.name')" />
      <TextField v-model="form.nickname" :label="t('persona.fields.nickname')" :placeholder="t('persona.nickPh')" />
      <TagField v-model="form.tags" :label="t('persona.fields.tags')" :known="known" />
      <TextField v-model="form.bio" multiline :rows="4" :label="t('persona.fields.bio')" />
    </div>
    <template #actions><GlassButton block @click="save">{{ t('common.save') }}</GlassButton></template>
  </BottomSheet>
  <ModalDialog
    v-model:open="removing" :title="t('persona.removeConfirm', { name: persona?.name ?? '' })" :message="t('persona.removeHint')" danger
    :confirm-text="t('common.delete')" @confirm="done((r) => r.remove(persona!.id))"
  />
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 12px; padding-bottom: 8px; }
  .ava { align-self: center; border-radius: 50%; }
  .acts { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
  .acts [aria-pressed='true'] { background: var(--accent-soft); }
  .acts [aria-pressed='true'] :deep(svg) { fill: currentColor; }
}
</style>
