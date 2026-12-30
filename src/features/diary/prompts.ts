// 他寫日記用的提示詞，都可以在提示詞 App 改。
import type { PromptExtension } from '@/core/feature'

export const prompts: PromptExtension = {
  texts: [
    { key: 'diary.ai.task', label: 'diary.prompts.task', vars: ['user', 'now'] },
    { key: 'diary.ai.pages', label: 'diary.prompts.pages', vars: ['user', 'pages'] },
    { key: 'diary.ai.empty', label: 'diary.prompts.empty', vars: ['user'] },
    { key: 'diary.ai.adorn', label: 'diary.prompts.adorn', vars: ['user'] },
  ],
}
