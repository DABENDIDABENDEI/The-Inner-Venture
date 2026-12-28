import type { PromptExtension } from '@/core/feature'

export const prompts: PromptExtension = {
  texts: [
    { key: 'games.ai.start', label: 'games.prompts.start', vars: ['user', 'game'] },
    { key: 'games.ai.move', label: 'games.prompts.move', vars: ['user', 'game', 'side', 'lead'] },
    { key: 'games.ai.moment', label: 'games.prompts.moment', vars: ['user', 'game', 'moment', 'lead'] },
    { key: 'games.ai.said', label: 'games.prompts.said', vars: ['user', 'game', 'lead', 'text'] },
    { key: 'games.ai.end', label: 'games.prompts.end', vars: ['user', 'game', 'result'] },
    { key: 'games.ai.recent', label: 'games.prompts.recent' },
    { key: 'games.links.matchesText', label: 'games.prompts.matches', vars: ['user'] },
  ],
}
