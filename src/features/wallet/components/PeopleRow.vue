<script setup lang="ts">
// 群裡發給誰：一排頭像。all：第一個是「所有人」。
import type { TalkPerson } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, Icon } from '@/ui'
import { ALL } from '../types'

const model = defineModel<string>({ required: true })
defineProps<{ people: TalkPerson[]; all?: boolean }>()
const { t } = useI18n()
</script>

<template>
  <div class="who">
    <span class="label">{{ t('wallet.send.to') }}</span>
    <div class="row" role="radiogroup" :aria-label="t('wallet.send.to')">
      <button v-if="all" type="button" role="radio" :aria-checked="model === ALL" @click="model = ALL"><span class="every"><Icon name="users" :size="22" /></span>{{ t('wallet.send.all') }}</button>
      <button v-for="p in people" :key="p.id" type="button" role="radio" :aria-checked="model === p.id" :data-to="p.id" @click="model = p.id"><AvatarBlob :seed="p.seed" :asset-id="p.avatarId" :size="44" shape="round" /><span class="name">{{ p.name }}</span></button>
    </div>
  </div>
</template>

<style scoped>
@layer features {
  .who { display: grid; gap: 8px; }
  .label { font-size: 12.500px; color: var(--text-soft); }
  .row { display: flex; gap: 6px; overflow-x: auto; margin-inline: -20px; padding: 2px 18px 4px; scrollbar-width: none; }
  button { width: 66px; flex: none; display: grid; justify-items: center; gap: 5px; padding: 6px 2px; border-radius: 16px; font-size: 12px; }
  button[aria-checked='true'] { background: var(--ghost-bg); box-shadow: inset 0 0 0 1.500px var(--accent); }
  .every { width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; background: var(--ghost-bg); border: 1px solid var(--ghost-border); }
  .name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
}
</style>
