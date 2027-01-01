<script setup lang="ts">
// 桌上放著每位角色的手機，點一支拿起來。角色多的時候可以搜尋、照標籤看。從角色卡過來（?with=角色）就直接拿那一支。
import { onMounted, ref, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { listPeople, rememberCompanion, type Person } from '@/core/identity'
import { AppScreen, AsyncBlock, EmptyState, FEW, PeopleBar, usePeople } from '@/ui'
import PhoneTile from '../components/PhoneTile.vue'
import { useClock } from '../composables/useClock'
import { lockPhone } from '../logic/session'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { time } = useClock()
const people = shallowRef<Person[]>([])
const find = usePeople(() => people.value, 'his-phone')
const loading = ref(true)
const error = ref<unknown>(null)
const lifting = ref('')

async function load(): Promise<void> {
  loading.value = true
  error.value = null
  try { people.value = await listPeople() } catch (err) { error.value = err } finally { loading.value = false }
}
async function take(id: string): Promise<void> {
  lifting.value = id
  rememberCompanion('his-phone', id)
  await router.push(featureRoute('his-phone', 'phone', { with: id }))
}
onMounted(async () => {
  lockPhone()
  if (route.query.with) return router.replace(featureRoute('his-phone', 'phone', { with: String(route.query.with) }))
  await load()
})
</script>

<template>
  <AppScreen screen="his-phone-desk" feature="his-phone" :title="t('his-phone.title')" back-to="/">
    <AsyncBlock :loading="loading" :error="error" @retry="load">
      <EmptyState v-if="!people.length" :text="t('common.person.none')"><RouterLink :to="featureRoute('character', 'edit')">{{ t('common.person.write') }}</RouterLink></EmptyState>
      <PeopleBar v-if="people.length > FEW" :find="find" />
      <EmptyState v-if="people.length && !find.shown.length" :text="t('common.find.none')" />
      <div class="desk" :class="{ many: people.length > FEW }">
        <PhoneTile v-for="p in find.shown" :key="p.id" :person="p" :time="time" :lifting="lifting === p.id" @click="take(p.id)" />
      </div>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .desk { display: grid; grid-template-columns: repeat(auto-fit, minmax(132px, 172px)); justify-content: center; gap: 24px 18px; padding: 12px 6px 30px; }
  /* 角色多就一排三支以上。 */
  .many { grid-template-columns: repeat(auto-fill, minmax(clamp(94px, 16cqw, 150px), 1fr)); gap: 20px 12px; padding-inline: 0; }
}
</style>
