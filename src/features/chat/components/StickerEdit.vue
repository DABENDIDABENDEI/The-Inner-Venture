<script setup lang="ts">
// 改一張表情：名稱、放在哪一組、刪除。
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, TextField } from '@/ui'
import { BUILT_IN, packName, type Sticker, type StickerPack } from '../data/stickers'
import StickerImage from './StickerImage.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ sticker?: Sticker; pack: string; packs: StickerPack[] }>()
const emit = defineEmits<{ save: [name: string, pack: string]; remove: [] }>()
const { t } = useI18n()
const name = ref('')
const to = ref('')
const places = computed(() => props.packs.filter((p) => p.id !== BUILT_IN))
const dirty = computed(() => name.value.trim() !== (props.sticker?.name ?? '') || to.value !== props.pack)
watch(open, (on) => {
  if (!on) return
  name.value = props.sticker?.name ?? ''
  to.value = props.pack
})
function save(): void {
  emit('save', name.value.trim(), to.value)
  open.value = false
}
function remove(): void {
  emit('remove')
  open.value = false
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('chat.sticker.edit')" :dirty="dirty" @save="save">
    <div v-if="sticker" class="edit">
      <StickerImage :sticker="sticker" quiet class="big" />
      <TextField v-model="name" :label="t('chat.sticker.name')" :placeholder="t('chat.sticker.nameHint')" />
      <div v-if="places.length > 1" class="places" role="radiogroup" :aria-label="t('chat.sticker.move')">
        <span>{{ t('chat.sticker.move') }}</span>
        <button v-for="p in places" :key="p.id" type="button" role="radio" :aria-checked="to === p.id" :data-place="p.id" @click="to = p.id">{{ packName(p) }}</button>
      </div>
    </div>
    <template #actions>
      <div class="acts">
        <GlassButton variant="ghost" data-act="sticker-remove" @click="remove">{{ t('chat.sticker.remove') }}</GlassButton>
        <GlassButton block :disabled="!dirty" data-act="sticker-save" @click="save">{{ t('common.save') }}</GlassButton>
      </div>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .edit { display: grid; gap: 16px; padding-bottom: 8px; }
  .big { width: 150px; height: 150px; margin: 0 auto; }
  .places { display: flex; flex-wrap: wrap; gap: 8px; }
  .places span { width: 100%; font-size: 13px; color: var(--text-soft); }
  .places button { min-height: 40px; max-width: 100%; padding: 0 16px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; border: 1px solid var(--ghost-border); border-radius: 20px; font-size: 14px; }
  .places [aria-checked='true'] { border-color: var(--accent); background: var(--accent-soft); }
  .acts { display: flex; gap: 10px; }
}
</style>
