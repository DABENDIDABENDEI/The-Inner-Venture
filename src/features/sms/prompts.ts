import type { PromptExtension } from '@/core/feature'

export const prompts: PromptExtension = {
  texts: [
    { key: 'sms.ai.reply', label: 'sms.prompts.reply', vars: ['user'] },
    { key: 'sms.ai.first', label: 'sms.prompts.first', vars: ['user'] },
    { key: 'sms.ai.shut', label: 'sms.prompts.shut', vars: ['user'] },
    { key: 'sms.ai.blocked', label: 'sms.prompts.blocked', vars: ['user'] },
    { key: 'sms.ai.chats', label: 'sms.prompts.chats', vars: ['user', 'time'] },
    { key: 'sms.ai.wasBlocked', label: 'sms.prompts.wasBlocked', vars: ['user'] },
    { key: 'sms.ai.wasFreed', label: 'sms.prompts.wasFreed', vars: ['user'] },
    { key: 'sms.ai.wasShut', label: 'sms.prompts.wasShut', vars: ['user'] },
    { key: 'sms.ai.wasOpened', label: 'sms.prompts.wasOpened', vars: ['user'] },
    { key: 'sms.links.recentText', label: 'sms.prompts.recent', vars: ['user'] },
    { key: 'sms.links.blockedText', label: 'sms.prompts.blockedNow', vars: ['user'] },
  ],
}
