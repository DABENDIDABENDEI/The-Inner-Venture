<script setup lang="ts">
// 使用者：你在故事裡是誰。可以有好幾個身分，選一個當「現在的我」。已經開始的聊天各自記得你是誰，不會跟著變。
import { reactive, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { loadRepo, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, AvatarBlob, BottomSheet, GlassButton, GlassCard, Icon, TextField, showToast, useDraft } from '@/ui'
import ImagePicker from '@/ui/components/ImagePicker.vue'
import { useFriends } from '../composables/useFriends'
import type { PersonaRepo } from '../data/repo'
import type { Persona } from '../types'

const { t } = useI18n()
const { data, loading, error, reload } = useRepoQuery('persona', (r: PersonaRepo) => r.list())
const friends = useFriends()
const editing = ref(false)
const form = reactive<Omit<Persona, 'id'> & { id?: string }>({ name: '', seed: 0, nickname: '', bio: '', avatarId: undefined })
const { dirty, mark } = useDraft(() => form)
const repo = (): Promise<PersonaRepo> => loadRepo<PersonaRepo>('persona')

function open(p?: Persona): void {
  Object.assign(form, { avatarId: undefined }, p ?? { id: undefined, name: '', seed: Math.floor(Math.random() * 6), nickname: '', bio: '' })
  mark()
  editing.value = true
}
async function save(): Promise<void> {
  if (!form.name.trim()) return showToast(t('persona.needName'))
  await (await repo()).save({ ...form, name: form.name.trim() })
  editing.value = false
  await reload()
}
async function use(id: string): Promise<void> {
  await (await repo()).setActive(id)
  showToast(t('persona.switched'))
  await reload()
}
</script>

<template>
  <AppScreen screen="persona" feature="persona" :title="t('persona.title')" back-to="/">
    <template #end>
      <GlassButton variant="round" :aria-label="t('persona.new')" @click="open()"><Icon name="plus" /></GlassButton>
    </template>
    <p class="serif lead">{{ t('persona.whisper') }}</p>
    <p class="hint">{{ t('persona.scope') }}</p>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <div v-if="data" class="list">
        <GlassCard v-for="p in data.items" :key="p.id" radius="card" pad="16px 18px" class="card" :data-state="p.id === data.activeId ? 'active' : undefined">
          <div class="head">
            <AvatarBlob :seed="p.seed" :asset-id="p.avatarId" :size="52" shape="round" />
            <div class="who">
              <span class="name">{{ p.name }}</span>
              <span class="nick">{{ t('persona.calledAs', { name: p.nickname || p.name }) }}</span>
            </div>
            <span v-if="p.id === data.activeId" class="now">{{ t('persona.active') }}</span>
          </div>
          <p class="bio">{{ p.bio }}</p>
          <div v-if="friends[p.id]" class="known">
            <span class="faces"><AvatarBlob v-for="c in friends[p.id].slice(0, 6)" :key="c.id" :seed="c.seed" :asset-id="c.avatarId" :size="24" shape="round" /></span>
            <span>{{ t('persona.knownBy', { names: friends[p.id].slice(0, 3).map((c) => c.name).join('、'), n: friends[p.id].length }, friends[p.id].length > 3 ? 2 : 1) }}</span>
          </div>
          <div class="btns">
            <GlassButton variant="ghost" size="sm" @click="open(p)">{{ t('persona.edit') }}</GlassButton>
            <GlassButton v-if="p.id !== data.activeId" size="sm" @click="use(p.id)">{{ t('persona.use') }}</GlassButton>
          </div>
        </GlassCard>
      </div>
    </AsyncBlock>
    <BottomSheet v-model:open="editing" :title="form.id ? t('persona.edit') : t('persona.new')" :dirty="dirty" @save="save">
      <div class="form">
        <button type="button" class="ava" :aria-label="t('persona.changeColor')" @click="form.seed = (form.seed + 1) % 6"><AvatarBlob :seed="form.seed" :asset-id="form.avatarId" :size="64" shape="round" /></button>
        <ImagePicker v-if="editing" v-model="form.avatarId" :label="t('persona.pickAvatar')" />
        <TextField v-model="form.name" :label="t('persona.fields.name')" />
        <TextField v-model="form.nickname" :label="t('persona.fields.nickname')" :placeholder="t('persona.nickPh')" />
        <TextField v-model="form.bio" multiline :rows="4" :label="t('persona.fields.bio')" />
      </div>
      <template #actions>
        <GlassButton block @click="save">{{ t('common.save') }}</GlassButton>
      </template>
    </BottomSheet>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .lead { font-size: 17px; opacity: 0.85; margin-bottom: 14px; }
  .hint { margin: -8px 0 14px; font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .known { display: flex; align-items: center; gap: 10px; font-size: 12.5px; opacity: 0.9; }
  .faces { flex: none; display: flex; }
  .faces > * + * { margin-inline-start: -8px; }
  .list { display: flex; flex-direction: column; gap: var(--space-4); }
  .card { display: flex; flex-direction: column; gap: 10px; }
  .card[data-state='active'] { --glass-border: var(--accent); }
  .head { display: flex; align-items: center; gap: 12px; }
  .who { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .name { font-size: 16px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .nick { font-size: 12px; opacity: 0.92; }
  .now { flex: none; height: 24px; padding: 0 10px; border-radius: 12px; background: var(--accent-soft); font-size: 11px; line-height: 24px; }
  .bio { font-size: 14px; line-height: 1.7; opacity: 0.94; }
  .btns { display: flex; gap: 8px; justify-content: flex-end; }
  .form { display: flex; flex-direction: column; gap: 12px; padding-bottom: 8px; }
  .ava { align-self: center; border-radius: 50%; }
}
</style>
