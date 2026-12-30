<script setup lang="ts">
// 按功能查看：每個功能一個按鈕，點了看完整說明。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon, type IconName } from '@/ui'
import SettingsGroup from '../SettingsGroup.vue'
import { topicsIn, type Topic } from '../../help/topics'
import TopicSheet from './TopicSheet.vue'

const { t } = useI18n()
const picked = ref<Topic>()
const topics = computed(() => topicsIn())
</script>

<template>
  <SettingsGroup :title="t('shell.help.byTopic')">
    <div class="topics">
      <button v-for="x in topics" :key="x.id" type="button" :data-topic="x.id" @click="picked = x"><Icon :name="(x.icon as IconName)" :size="19" /><span>{{ x.name }}</span></button>
    </div>
    <TopicSheet v-model="picked" />
  </SettingsGroup>
</template>

<style scoped>
@layer components {
  .topics { padding: 12px var(--row-pad) 14px; display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 8px; }
  button {
    min-width: 0; min-height: 46px; padding: 6px 12px; border-radius: 14px; display: flex; align-items: center; gap: 8px; text-align: left; font-size: 13.5px;
    color: inherit; border: 1px solid var(--ghost-border); background: var(--ghost-bg);
  }
  svg { flex: none; color: var(--settings-primary); }
  span { min-width: 0; line-height: 1.3; }
}
</style>
