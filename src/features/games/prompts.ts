import type { PromptExtension } from '@/core/feature'

export const prompts: PromptExtension = {
  texts: [
    { key: 'games.ai.start', label: 'games.prompts.start', vars: ['user', 'game'] },
    { key: 'games.ai.move', label: 'games.prompts.move', vars: ['user', 'game', 'side', 'lead'] },
    { key: 'games.ai.moment', label: 'games.prompts.moment', vars: ['user', 'game', 'moment', 'lead'] },
    { key: 'games.ai.said', label: 'games.prompts.said', vars: ['user', 'game', 'lead', 'text'] },
    { key: 'games.ai.end', label: 'games.prompts.end', vars: ['user', 'game', 'result'] },
    { key: 'games.ai.recent', label: 'games.prompts.recent' },
    { key: 'games.ai.clue', label: 'games.prompts.clue', vars: ['user', 'word'] },
    { key: 'games.ai.clueAgain', label: 'games.prompts.clueAgain', vars: ['user', 'word', 'text'] },
    { key: 'games.ai.look', label: 'games.prompts.look', vars: ['user'] },
    { key: 'games.ai.draw', label: 'games.prompts.draw', vars: ['user', 'word'] },
    { key: 'games.ai.drawMore', label: 'games.prompts.drawMore', vars: ['user', 'word'] },
    { key: 'games.ai.answer', label: 'games.prompts.answer', vars: ['user', 'word', 'text'] },
    { key: 'games.ai.question', label: 'games.prompts.question', vars: ['user', 'n'] },
    { key: 'games.ai.truth', label: 'games.prompts.truth', vars: ['user', 'text'] },
    { key: 'games.ai.hear', label: 'games.prompts.hear', vars: ['user', 'question', 'text'] },
    { key: 'games.ai.truthAsk', label: 'games.prompts.truthAsk', vars: ['user'] },
    { key: 'games.ai.over', label: 'games.prompts.over', vars: ['user', 'game', 'word', 'result'] },
    { key: 'games.ai.after', label: 'games.prompts.after', vars: ['user', 'list'] },
    { key: 'games.links.matchesText', label: 'games.prompts.matches', vars: ['user'] },
  ],
}
