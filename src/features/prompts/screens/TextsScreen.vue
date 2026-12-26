<script setup lang="ts">
// 每件事的提示詞：各功能登記過的都列在這裡，照 App 分組。?key= 從別的畫面過來時直接打開那一段，返回時回到那裡（?chat=）。
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import type { PromptText } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { currentText, isChanged, textGroups } from '@/core/wording'
import { AppScreen, GlassCard, Icon, type IconName } from '@/ui'
import TextSheet from '../components/TextSheet.vue'

const { t } = useI18n()
const { query } = useRoute()
const groups = textGroups()
const editing = ref<PromptText | undefined>(groups.flatMap((g) => g.items).find((x) => x.key === query.key))
/** 列表上把 {變數} 寫成看得懂的名字。 */
const summary = (x: PromptText): string => (x.vars ?? []).reduce((s, v) => s.replaceAll(`{${v}}`, `〔${t(`prompt.args.${v}`)}〕`), currentText(x))
const back = query.chat ? `/app/chat/settings?id=${encodeURIComponent(String(query.chat))}` : '/app/prompts/home'
</script>

<template>
  <AppScreen screen="prompt-texts" feature="prompts" :title="t('prompts.texts.title')" :back-to="back" frost>
    <div class="page">
      <p class="hint">{{ t('prompts.texts.hint') }}</p>
      <GlassCard v-for="g in groups" :key="g.id" radius="card" pad="6px var(--card-inset)" class="group">
        <h2><Icon :name="g.icon as IconName" :size="18" />{{ g.name }}</h2>
        <button v-for="x in g.items" :key="x.key" type="button" :data-text="x.key" :data-state="isChanged(x.key) ? 'on' : 'off'" @click="editing = x">
          <span class="top"><b>{{ t(x.label) }}</b><small v-if="isChanged(x.key)">{{ t('prompts.texts.changed') }}</small></span>
          <span class="text">{{ summary(x) }}</span>
        </button>
      </GlassCard>
    </div>
    <TextSheet v-model:item="editing" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .page { max-width: 620px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; padding: 2px 0 24px; }
  .hint { margin: 0 4px; font-size: 13px; line-height: 1.6; color: var(--text-soft); }
  h2 { display: flex; align-items: center; gap: 8px; padding: 12px 0 8px; font-size: 14.5px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .group button { width: 100%; min-height: 60px; padding: 11px 0; display: flex; flex-direction: column; justify-content: center; gap: 4px; border-top: 1px solid var(--hairline); color: inherit; text-align: start; }
  .group button:hover b { text-decoration: underline; }
  .top { display: flex; align-items: center; gap: 8px; }
  b { font-size: 15px; font-weight: var(--weight-regular); }
  small { padding: 1px 8px; border-radius: var(--radius-pill); background: var(--pill-bg); color: var(--pill-text); font-size: 11px; text-shadow: none; }
  .text { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12.5px; line-height: 1.5; color: var(--text-soft); }
}
</style>
