<script setup lang="ts">
// 輸入列下面的表情：點一個就放進正在寫的那句話。
import { useI18n } from '@/core/i18n'

const emit = defineEmits<{ pick: [emoji: string] }>()
const { t } = useI18n()
const EMOJI = '😀 😂 🥹 😊 😍 🥰 😘 😋 😜 🤭 🫣 🤔 😏 🙄 😮‍💨 😴 😳 🥺 😢 😭 😤 😡 🤯 😱 🫠 🤡 👻 🐶 🐱 🐰 🐻 🐧 👍 👎 👌 🙏 👏 💪 🫶 🤝 ❤️ 💔 💤 ✨ 🎉 🌙 ☀️ 🌧️ 🌸 🍚 🍜 🍟 🍕 🍰 🧋 ☕'.split(' ')
</script>

<template>
  <div class="emoji" role="group" :aria-label="t('chat.emoji')">
    <button v-for="e in EMOJI" :key="e" type="button" @click="emit('pick', e)">{{ e }}</button>
  </div>
</template>

<style scoped>
@layer features {
  .emoji { height: min(206px, 32vh); overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(44px, 1fr)); align-content: start; padding-top: 6px; }
  .emoji::-webkit-scrollbar { display: none; }
  button { height: 44px; font-size: 25px; line-height: 1; border-radius: 12px; }
  button:hover { background: var(--hairline); }
}
</style>
