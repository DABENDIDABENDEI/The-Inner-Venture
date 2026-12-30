// 聊天的提示詞接口：他怎麼看你們、你們的小本子（放進聊天），和整理記憶、請他重新想一想用的提示詞。
import { loadRepo, type ChatLinkContext, type PromptExtension } from '@/core/feature'
import { formatDateTime } from '@/core/i18n'
import { wording } from '@/core/wording'
import type { ChatRepo } from './data/repo'
import { noteLines } from './logic/bond'
import type { ChatContact } from './types'

const contact = async ({ chatId }: ChatLinkContext): Promise<ChatContact | undefined> => (await loadRepo<ChatRepo>('chat')).getContact(chatId)

export const prompts: PromptExtension = {
  slots: [
    {
      name: 'bond', label: 'chat.bond.title', place: 'before',
      build: async (ctx) => {
        const bond = (await contact(ctx))?.bond
        if (!bond?.name && !bond?.feeling) return ''
        return `${wording('chat.bond.slot', { user: ctx.userName, when: formatDateTime(new Date(bond.at)) })}\n${[bond.name, bond.feeling].filter(Boolean).join('\n')}`
      },
    },
    {
      name: 'notes', label: 'chat.notes.title', place: 'before',
      build: async (ctx) => {
        const lines = noteLines((await contact(ctx))?.notes, (text) => wording('chat.notes.doneText', { text }), (text) => wording('chat.notes.mineText', { user: ctx.userName, text }))
        return lines.length ? `${wording('chat.notes.slot', { user: ctx.userName })}\n${lines.join('\n')}` : ''
      },
    },
  ],
  texts: [
    { key: 'chat.memory.system', label: 'chat.memory.promptLabel', vars: ['char', 'user'] },
    { key: 'chat.memory.groupSystem', label: 'chat.memory.groupLabel', vars: ['group', 'names', 'user'] },
    { key: 'chat.memory.auto', label: 'chat.memory.autoLabel', vars: ['char', 'user'] },
    { key: 'chat.memory.groupAuto', label: 'chat.memory.groupAutoLabel', vars: ['group', 'names', 'user'] },
    { key: 'chat.group.know', label: 'chat.group.knowLabel', vars: ['group'] },
    { key: 'chat.group.everyone', label: 'chat.group.everyoneLabel', vars: ['names'] },
    { key: 'chat.group.only', label: 'chat.group.onlyLabel', vars: ['names'] },
    { key: 'chat.days.know', label: 'chat.days.knowLabel', vars: ['user', 'n'] },
    { key: 'chat.days.knowMark', label: 'chat.days.knowMarkLabel', vars: ['user', 'n'] },
    { key: 'chat.block.know', label: 'chat.block.knowLabel', vars: ['user', 'time'] },
    { key: 'chat.block.knowFreed', label: 'chat.block.knowFreedLabel', vars: ['user', 'time', 'when'] },
    { key: 'chat.star.knowText', label: 'chat.star.know', vars: ['user', 'text'] },
    { key: 'chat.star.state', label: 'chat.star.stateLabel', vars: ['text'] },
    { key: 'chat.status.know', label: 'chat.status.knowLabel', vars: ['text'] },
    { key: 'chat.ideas.along', label: 'chat.ideas.alongLabel', vars: ['user'] },
    { key: 'chat.ideas.system', label: 'chat.ideas.systemLabel', vars: ['user', 'char'] },
    { key: 'chat.bond.ask', label: 'chat.bond.askLabel', vars: ['user'] },
    { key: 'chat.bond.slot', label: 'chat.bond.slotLabel', vars: ['user', 'when'] },
    { key: 'chat.notes.ask', label: 'chat.notes.askLabel', vars: ['user'] },
    { key: 'chat.notes.slot', label: 'chat.notes.slotLabel', vars: ['user'] },
    { key: 'chat.notes.mineText', label: 'chat.notes.mineLabel', vars: ['user', 'text'] },
    { key: 'chat.notes.doneText', label: 'chat.notes.doneLabel', vars: ['text'] },
    { key: 'chat.greet.morning', label: 'chat.greet.labels.morning', vars: ['user'] },
    { key: 'chat.greet.night', label: 'chat.greet.labels.night', vars: ['user'] },
    { key: 'chat.greet.miss', label: 'chat.greet.labels.miss', vars: ['user'] },
    { key: 'chat.greet.mark', label: 'chat.greet.labels.mark', vars: ['user', 'n'] },
    { key: 'chat.greet.group.lively', label: 'chat.greet.labels.lively', vars: ['group', 'user'] },
    { key: 'chat.greet.group.lonely', label: 'chat.greet.labels.lonely', vars: ['group', 'user'] },
    { key: 'chat.greet.group.mark', label: 'chat.greet.labels.groupMark', vars: ['group', 'n'] },
    { key: 'chat.call.rule', label: 'chat.call.labels.rule', vars: ['char', 'user'] },
    { key: 'chat.call.pick', label: 'chat.call.labels.pick', vars: ['user'] },
    { key: 'chat.call.dialed', label: 'chat.call.labels.dialed', vars: ['user'] },
    { key: 'chat.call.opened', label: 'chat.call.labels.opened', vars: ['user'] },
    { key: 'chat.call.answered', label: 'chat.call.labels.answered', vars: ['user', 'text'] },
    { key: 'chat.call.groupRule', label: 'chat.call.labels.groupRule', vars: ['names', 'user'] },
    { key: 'chat.call.groupPick', label: 'chat.call.labels.groupPick', vars: ['user'] },
    { key: 'chat.call.groupDialed', label: 'chat.call.labels.groupDialed', vars: ['user'] },
    { key: 'chat.call.groupOpened', label: 'chat.call.labels.groupOpened', vars: ['user'] },
    { key: 'chat.call.groupAnswered', label: 'chat.call.labels.groupAnswered', vars: ['name', 'user', 'text'] },
    { key: 'chat.call.absent', label: 'chat.call.labels.absent', vars: ['names'] },
    { key: 'chat.call.quiet', label: 'chat.call.labels.quiet', vars: ['user'] },
    { key: 'chat.call.missedCue', label: 'chat.call.labels.missed', vars: ['user'] },
    { key: 'chat.call.declinedCue', label: 'chat.call.labels.declined', vars: ['user'] },
    { key: 'chat.sticker.state', label: 'chat.sticker.stateLabel', vars: ['names'] },
    { key: 'chat.sticker.none', label: 'chat.sticker.noneLabel', vars: [] },
    { key: 'chat.sticker.naming', label: 'chat.sticker.namingLabel', vars: [] },
    { key: 'chat.call.laterState', label: 'chat.call.labels.later', vars: ['text'] },
  ],
}
