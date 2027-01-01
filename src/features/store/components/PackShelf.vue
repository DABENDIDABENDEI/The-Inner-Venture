<script setup lang="ts">
// 美化包的架子：每一套是三支小手機疊在一起；點開放大看，選要用在哪裡，直接換上。清單和換法來自外殼登記的窗口。
import { computed, reactive, ref } from 'vue'
import { useI18n, joined } from '@/core/i18n'
import { LOOK_PLACES, lookShelf, type Look, type LookPlace } from '@/core/theme'
import { BottomSheet, GlassButton, Icon, showToast } from '@/ui'
import { placeName } from '../logic/looks'

const { t } = useI18n()
const shelf = computed(() => lookShelf.value)
const rows = computed(() => (shelf.value?.list() ?? []).map((look) => ({ ...look, at: LOOK_PLACES.filter((p) => shelf.value?.at(p) === look.id) })))
const lineOf = (look: Look): string => t(look.mine ? 'store.looks.mine' : `store.looks.lines.${look.id}`)
const stateOf = (at: LookPlace[]): string => (at.length === LOOK_PLACES.length ? t('store.looks.using') : joined(at.map(placeName)))

const picked = ref<Look>()
const open = computed({ get: () => !!picked.value, set: (v) => { if (!v) picked.value = undefined } })
const where = reactive<Record<LookPlace, boolean>>({ home: true, chat: true, apps: true })
const chosen = computed(() => LOOK_PLACES.filter((p) => where[p]))
/** 選的地方都已經是這一套，就不用再按。 */
const same = computed(() => chosen.value.every((p) => shelf.value?.at(p) === picked.value?.id))

function view(look: Look): void {
  for (const p of LOOK_PLACES) where[p] = true
  picked.value = look
}
function apply(): void {
  if (!picked.value) return
  shelf.value?.use(picked.value.id, chosen.value)
  showToast(t('store.looks.applied', { name: picked.value.name }))
  picked.value = undefined
}
</script>

<template>
  <div v-if="shelf" class="shelf">
    <button v-for="p in rows" :key="p.id" type="button" class="look" :data-pack="p.id" :data-state="p.at.length ? 'using' : 'off'" :aria-label="t('store.looks.view', { name: p.name })" @click="view(p)">
      <span class="show"><component :is="shelf.stage" :pack="p.id" /></span>
      <span class="name">{{ p.name }}</span>
      <span class="line">{{ lineOf(p) }}</span>
      <span v-if="p.at.length" class="state">{{ stateOf(p.at) }}</span>
    </button>
  </div>
  <BottomSheet v-model:open="open" :title="picked?.name">
    <div v-if="picked && shelf" class="view">
      <p class="line">{{ lineOf(picked) }}</p>
      <div class="places" role="group" :aria-label="t('store.looks.pick')">
        <button v-for="p in LOOK_PLACES" :key="p" type="button" class="place" :data-place="p" :aria-pressed="where[p]" @click="where[p] = !where[p]">
          <span class="big"><component :is="shelf.preview" :place="p" :pack="picked.id" /></span>
          <span class="tick"><Icon v-if="where[p]" name="check" :size="13" /></span>
          <span>{{ placeName(p) }}</span>
        </button>
      </div>
    </div>
    <template #actions>
      <div class="acts">
        <RouterLink to="/beautify" class="more">{{ t('store.looks.more') }}</RouterLink>
        <GlassButton size="lg" class="go" :disabled="!chosen.length || same" @click="apply">{{ t(same && chosen.length ? 'store.looks.using' : 'store.looks.apply') }}</GlassButton>
      </div>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .shelf { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 12px; }
  .look { min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 3px; color: inherit; text-align: left; }
  .show { position: relative; display: block; width: 100%; margin-bottom: 6px; border-radius: 22px; }
  .look[data-state='using'] .show::after { content: ''; position: absolute; inset: 0; border: 2.5px solid var(--control); border-radius: inherit; }
  .look:active .show { transform: scale(0.98); }
  .name { font-size: 15px; font-weight: var(--weight-medium); letter-spacing: 1px; }
  .line { font-size: 12px; line-height: 1.5; color: var(--text-soft); }
  .state { max-width: 100%; margin-top: 3px; padding: 2px 10px; border-radius: 11px; background: var(--pill-bg); color: var(--pill-text); font-size: 11px; line-height: 1.6; }
  .view { display: flex; flex-direction: column; gap: 16px; }
  .places { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  .place { position: relative; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 8px; color: inherit; font-size: 13px; }
  .big { width: 100%; max-width: 128px; height: 188px; transition: opacity 0.2s ease; }
  .place[aria-pressed='false'] .big { opacity: 0.45; }
  .tick { position: absolute; right: max(-4px, calc(50% - 70px)); top: -6px; width: 24px; height: 24px; display: grid; place-items: center; border: 1.5px solid var(--glass-solid); border-radius: 50%; background: var(--pill-bg); color: var(--pill-text); }
  .place[aria-pressed='false'] .tick { border-color: var(--ghost-border); background: var(--glass-solid); }
  .acts { display: flex; align-items: center; gap: 12px; }
  .more { min-height: 44px; padding: 0 8px; display: flex; align-items: center; font-size: 13px; color: var(--text-soft); text-decoration: none; }
  .go { flex: 1; }
  @container phone (min-width: 700px) { .shelf { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
}
</style>
