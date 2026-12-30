// 他寫信用的提示詞，都可以在提示詞 App 改。
import type { PromptExtension } from '@/core/feature'

export const prompts: PromptExtension = {
  texts: [
    { key: 'letters.ai.task', label: 'letters.prompts.task', vars: ['user', 'now'] },
    { key: 'letters.ai.reply', label: 'letters.prompts.reply', vars: ['user', 'now', 'when', 'text'] },
    { key: 'letters.ai.topic', label: 'letters.prompts.topic', vars: ['user', 'text'] },
    { key: 'letters.ai.arrive', label: 'letters.prompts.arrive', vars: ['user', 'when'] },
    { key: 'letters.ai.day', label: 'letters.prompts.day', vars: ['user', 'n'] },
    { key: 'letters.ai.unread', label: 'letters.prompts.unread', vars: ['user'] },
    { key: 'letters.ai.past', label: 'letters.prompts.past', vars: ['recent'] },
  ],
}
