// 空間的提示詞：他留言、發動態、路人和廣場，每一件都可以在提示詞 App 改。
import type { PromptExtension } from '@/core/feature'

const POST = ['name', 'text', 'comments']

export const prompts: PromptExtension = {
  texts: [
    { key: 'space.ai.post', label: 'space.prompts.post' },
    { key: 'space.ask', label: 'space.prompts.ask', vars: POST },
    { key: 'space.askOwn', label: 'space.prompts.askOwn', vars: ['text', 'comments'] },
    { key: 'space.ai.target', label: 'space.prompts.target', vars: ['name', 'text'] },
    { key: 'space.stranger', label: 'space.prompts.stranger', vars: ['name', 'user'] },
    { key: 'space.ai.passers', label: 'space.prompts.passers', vars: ['names'] },
    { key: 'space.ai.crowd', label: 'space.prompts.crowd' },
    { key: 'space.ai.manners', label: 'space.prompts.manners' },
    { key: 'space.ai.crowdTask', label: 'space.prompts.crowdTask', vars: [...POST, 'regulars', 'taken'] },
    { key: 'space.ai.passer', label: 'space.prompts.passer', vars: ['name', 'bio'] },
    { key: 'space.ai.passerTask', label: 'space.prompts.passerTask', vars: ['author', 'text', 'comments', 'name', 'said'] },
    { key: 'space.ai.square', label: 'space.prompts.square' },
    { key: 'space.ai.squareTask', label: 'space.prompts.squareTask', vars: ['time', 'n', 'regulars', 'taken', 'recent'] },
  ],
}
