<script setup lang="ts">
// 使用者：你在故事裡是誰。可以有好幾個身分，選一個當「現在的我」。已經開始的聊天各自記得你是誰，不會跟著變。
import { computed, ref, shallowRef } from 'vue'
import { loadRepo, useRepoQuery } from '@/core/feature'
import { useI18n, joined } from '@/core/i18n'
import { countTags, listMyselves, type Filing } from '@/core/identity'
import { AppScreen, AsyncBlock, AvatarBlob, GlassButton, Icon, PeopleLibrary, showToast } from '@/ui'
import EditSheet from '../components/EditSheet.vue'
import { useFriends } from '../composables/useFriends'
import type { PersonaRepo } from '../data/repo'
import type { Persona } from '../types'

const { t } = useI18n()
const { data, loading, error, reload } = useRepoQuery('persona', async (r: PersonaRepo) => ({ ...await r.list(), people: await listMyselves() }))
const friends = useFriends()
const editing = ref(false)
const persona = shallowRef<Persona>()
const known = computed(() => countTags(data.value?.people ?? []).map((x) => x.tag))
const nick = (id: string): string => { const p = data.value?.items.find((x) => x.id === id); return p?.nickname || p?.name || '' }

function open(id?: string): void {
  persona.value = data.value?.items.find((p) => p.id === id)
  editing.value = true
}
async function change(work: (r: PersonaRepo) => Promise<unknown>): Promise<boolean> {
  try { await work(await loadRepo<PersonaRepo>('persona')) } catch {
    showToast(t('common.error'), 'error')
    return false
  }
  await reload()
  return true
}
async function use(id: string): Promise<void> {
  if (await change((r) => r.setActive(id))) showToast(t('persona.switched'))
}
const file = (ids: string[], filing: Filing): Promise<boolean> => change((r) => r.file(ids, filing))
</script>

<template>
  <AppScreen screen="persona" feature="persona" :title="t('persona.title')" :sub="data ? t('persona.count', { n: data.items.length }) : undefined" back-to="/">
    <template #end>
      <GlassButton variant="round" :aria-label="t('persona.new')" @click="open()"><Icon name="plus" /></GlassButton>
    </template>
    <p class="hint">{{ t('persona.scope') }}</p>
    <AsyncBlock :loading="loading && !data" :error="error" @retry="reload">
      <PeopleLibrary v-if="data" :people="data.people" page="persona" start-look="row" :current="data.activeId" @pick="open" @file="file">
        <template #sub="{ person }">
          <span class="nick">{{ t('persona.calledAs', { name: nick(person.id) }) }}<b v-if="person.id === data.activeId" class="now">{{ t('persona.active') }}</b></span>
          <span v-if="friends[person.id]" class="known">
            <span class="faces"><AvatarBlob v-for="c in friends[person.id].slice(0, 4)" :key="c.id" :seed="c.seed" :asset-id="c.avatarId" :size="20" shape="round" /></span>
            <span>{{ t('persona.knownBy', { names: joined(friends[person.id].slice(0, 3).map((c) => c.name)), n: friends[person.id].length }, friends[person.id].length > 3 ? 2 : 1) }}</span>
          </span>
        </template>
        <template #end="{ person }"><GlassButton v-if="person.id !== data.activeId" size="sm" :aria-label="t('persona.useAs', { name: person.name })" @click="use(person.id)">{{ t('persona.useShort') }}</GlassButton></template>
      </PeopleLibrary>
    </AsyncBlock>
    <EditSheet v-model:open="editing" :persona="persona" :known="known" :active="persona?.id === data?.activeId" :last="data?.items.length === 1" @saved="reload" @use="use" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .hint { margin: 0 0 14px; font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .nick { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; font-size: 12.5px; }
  .now { padding: 0 9px; border-radius: 11px; background: var(--accent-soft); font-size: 11px; font-weight: 400; line-height: 21px; }
  .known { display: flex; align-items: center; gap: 8px; font-size: 12.5px; line-height: 1.4; opacity: 0.9; }
  .faces { flex: none; display: flex; }
  .faces > * + * { margin-inline-start: -8px; }
}
</style>
