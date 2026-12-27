import { companionFor, meFor, SAMPLE_CHARACTER } from '@/core/identity'
import type { PomodoroRepo } from './repo'
import type { PomoChatLine } from '../types'

/** 每位角色各聊各的，範例只屬於範例裡的他。 */
const chats: Record<string, PomoChatLine[]> = { [SAMPLE_CHARACTER]: [
  { id: 'c1', from: 'them', text: '休息一会儿吧，我们一起', time: '8:30' },
  { id: 'c2', from: 'me', text: '不，我要专心', time: '8:58' },
  { id: 'c3', from: 'them', text: '好吧，加油特种兵', time: '9:00' },
  { id: 'c4', from: 'them', text: '那我自己玩', time: '9:01' },
  { id: 'c5', from: 'them', text: '真是「好学生」', time: '9:01' },
] }

const repo: PomodoroRepo = {
  async getSession() {
    const him = await companionFor('pomodoro')
    const me = await meFor({ characterId: him?.id })
    return {
      companion: { id: him?.id ?? '', name: him?.name ?? '', avatarSeed: him?.seed ?? 0, avatarId: him?.avatarId },
      self: { avatarSeed: me?.seed ?? 4, avatarId: me?.avatarId },
      togetherMinutes: him?.id === SAMPLE_CHARACTER ? 134 : 0,
      round: 2,
      task: '画画',
      focusSeconds: 25 * 60,
      breakSeconds: 5 * 60,
      noise: 'rain',
    }
  },
  async getToday() {
    return { done: 3, minutes: 75 }
  },
  async listChat(id) {
    return (chats[id] ?? []).map((c) => ({ ...c }))
  },
  async sendChat(id, text, from = 'me') {
    const now = new Date()
    const line: PomoChatLine = { id: `c${Date.now()}`, from, text, time: `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}` }
    ;(chats[id] ??= []).push(line)
    return line
  },
}

export default repo
