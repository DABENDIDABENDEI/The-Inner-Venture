<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, CompanionSheet, GlassButton, Icon, ThemeFlipButton } from '@/ui'
import CompanionBar from '../components/CompanionBar.vue'
import FocusRing from '../components/FocusRing.vue'
import PeekLines from '../components/PeekLines.vue'
import ControlDock from '../components/ControlDock.vue'
import ChatPanel from '../components/ChatPanel.vue'
import { usePomodoro } from '../composables/usePomodoro'
import { formatTogether } from '../logic/clock'

const { t } = useI18n()
const { session, chat, loading, error, reload, noiseOn, chatOpen, openChat, choosing, meet, swapped, timer, send, theirLines, unread } = usePomodoro()
const him = computed(() => ({ seed: session.value?.companion.avatarSeed ?? 0, assetId: session.value?.companion.avatarId }))
const me = computed(() => ({ seed: session.value?.self.avatarSeed ?? 0, assetId: session.value?.self.avatarId }))
</script>

<template>
  <AppScreen screen="pomodoro" feature="pomodoro" :title="t('pomodoro.title')" :scroll="false">
    <template #end>
      <div class="ends">
        <ThemeFlipButton />
        <GlassButton disabled variant="round" :aria-label="t('pomodoro.history')"><Icon name="checklist" /></GlassButton>
      </div>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <div v-if="session" class="col">
        <CompanionBar
          :name="session.companion.name" :together="formatTogether(session.togetherMinutes)"
          :him="him" :me="me" :swapped="swapped" @swap="swapped = !swapped" @pick="choosing = true"
        />
        <FocusRing
          :left="timer.left.value" :total="timer.total.value" :running="timer.running.value" :rest="timer.mode.value === 'rest'"
          :round="session.round" :task="session.task" :noise="noiseOn ? t(`pomodoro.noise.${session.noise}`) : undefined"
        />
        <PeekLines :lines="theirLines" :seed="session.companion.avatarSeed" :asset-id="session.companion.avatarId" :unread="unread" @open="openChat" />
        <ControlDock
          :running="timer.running.value" :noise-on="noiseOn" :unread="unread"
          @noise="noiseOn = !noiseOn" @reset="timer.reset()" @toggle="timer.toggle()" @chat="openChat"
        />
      </div>
    </AsyncBlock>
    <ChatPanel v-if="session" v-model:open="chatOpen" :lines="chat" :name="session.companion.name" :character-id="session.companion.id" :seed="session.companion.avatarSeed" :asset-id="session.companion.avatarId" @send="send" />
    <CompanionSheet v-model:open="choosing" place="pomodoro" :title="t('pomodoro.changeWho')" :current="session?.companion.id" @pick="meet" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .ends { display: flex; gap: 8px; }
  .col { height: 100%; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; display: flex; flex-direction: column; }
  /* 電腦：左邊是兩個人和他說的話，右邊是計時和控制。 */
  @container phone (min-width: 1000px) {
    .col { display: grid; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr) minmax(0, 1.2fr); column-gap: 40px; }
    .col > :deep(.bar) { grid-area: 1 / 1; }
    .col > :deep(.peek) { grid-area: 2 / 1 / 4 / 2; }
    .col > :deep(.wrap) { grid-area: 1 / 2 / 3 / 3; max-height: 420px; --d: min(400px, 92cqw, 92cqh); }
    .col > :deep(.dock) { grid-area: 3 / 2; margin-top: 26px; }
  }
}
</style>
