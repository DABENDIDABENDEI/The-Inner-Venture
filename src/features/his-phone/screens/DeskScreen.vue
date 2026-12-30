<script setup lang="ts">
// 桌上放著每位角色的手機，螢幕亮著：時間、最近一則通知。點一支拿起來。從角色卡過來（?with=角色）就直接拿那一支。
import { onMounted, ref, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { listCharacters, rememberCompanion } from '@/core/identity'
import { AppScreen, AsyncBlock, EmptyState } from '@/ui'
import HisWall from '../components/HisWall.vue'
import { useClock } from '../composables/useClock'
import { readPhone, type Held } from '../composables/usePhone'
import { secretCount } from '../logic/secrets'
import { lockPhone } from '../logic/session'
import { toneOf } from '../logic/wall'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { time } = useClock()
const phones = shallowRef<Held[]>([])
const loading = ref(true)
const error = ref<unknown>(null)
const lifting = ref('')

async function load(): Promise<void> {
  loading.value = true
  error.value = null
  try { phones.value = await Promise.all((await listCharacters()).map(readPhone)) } catch (err) { error.value = err } finally { loading.value = false }
}
async function take(id: string): Promise<void> {
  lifting.value = id
  rememberCompanion('his-phone', id)
  await router.push(featureRoute('his-phone', 'phone', { with: id }))
}
const count = ({ phone }: Held): string => { const { found, all } = secretCount(phone); return all ? t('his-phone.found.count', { n: found, all }) : '' }
onMounted(async () => {
  lockPhone()
  if (route.query.with) return router.replace(featureRoute('his-phone', 'phone', { with: String(route.query.with) }))
  await load()
})
</script>

<template>
  <AppScreen screen="his-phone-desk" feature="his-phone" :title="t('his-phone.title')" back-to="/">
    <AsyncBlock :loading="loading" :error="error" @retry="load">
      <EmptyState v-if="!phones.length" :text="t('common.person.none')"><RouterLink :to="featureRoute('character', 'edit')">{{ t('common.person.write') }}</RouterLink></EmptyState>
      <div class="desk">
        <button v-for="h in phones" :key="h.owner.id" type="button" class="one" :data-person="h.owner.id" :data-lifting="lifting === h.owner.id || undefined" @click="take(h.owner.id)">
          <span class="phone" :data-tone="toneOf(h.owner.id, h.phone.look)">
            <HisWall :id="h.owner.id" :look="h.phone.look" />
            <span class="time" aria-hidden="true">{{ time }}</span>
            <span v-if="h.info.notices[0]" class="notice"><b>{{ h.info.notices[0].from }}</b>{{ h.info.notices[0].text }}</span>
            <i class="line" />
          </span>
          <span class="name">{{ h.owner.name }}</span><span class="count">{{ count(h) }}</span>
        </button>
      </div>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .desk { display: grid; grid-template-columns: repeat(auto-fit, minmax(132px, 172px)); justify-content: center; gap: 24px 18px; padding: 12px 6px 30px; }
  .one { min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 2px; color: inherit; transition: transform 0.25s cubic-bezier(.2, .8, .2, 1); }
  .phone { position: relative; width: 100%; aspect-ratio: 9 / 18.6; margin-bottom: 10px; padding: 0 9px; display: flex; flex-direction: column; align-items: center; overflow: hidden; border: 4px solid var(--his-frame); border-radius: 26px; color: rgb(var(--his-ink-rgb)); box-shadow: 0 18px 26px -18px rgb(var(--his-shade-rgb) / 0.65); }
  .phone > :not([data-part='his-wall']) { position: relative; z-index: 1; }
  .time { margin-top: 30px; font-size: 37px; font-weight: var(--weight-light); line-height: 1.1; font-variant-numeric: tabular-nums; }
  .notice { width: 100%; margin-top: auto; padding: 8px 10px; border-radius: 13px; font-size: 11.5px; line-height: 1.4; text-align: start; background: rgb(var(--his-ink-rgb) / 0.24); overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
  .notice b { display: block; font-weight: 500; }
  .line { width: 40px; height: 3px; margin: 12px 0 8px; border-radius: 2px; background: currentColor; opacity: 0.8; }
  .line:first-of-type { margin-top: auto; }
  .notice + .line { margin-top: 12px; }
  .name { max-width: 100%; font-size: 15.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .count { min-height: 1.5em; font-size: 12.5px; line-height: 1.5; color: var(--text-soft); }
  .one:hover { transform: translateY(-5px); }
  .one:active, .one[data-lifting] { transform: scale(1.05) translateY(-8px); }
}
</style>
