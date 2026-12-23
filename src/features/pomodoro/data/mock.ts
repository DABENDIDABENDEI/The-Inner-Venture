import { getMainCharacter, getMe } from '@/core/identity'
import type { PomodoroRepo } from './repo'
import type { PomoChatLine } from '../types'

const chat: PomoChatLine[] = [
  { id: 'c1', from: 'them', text: '休息一会儿吧，我们一起', time: '8:30' },
  { id: 'c2', from: 'me', text: '不，我要专心', time: '8:58' },
  { id: 'c3', from: 'them', text: '好吧，加油特种兵', time: '9:00' },
  { id: 'c4', from: 'them', text: '那我自己玩', time: '9:01' },
  { id: 'c5', from: 'them', text: '真是「好学生」', time: '9:01' },
]

const repo: PomodoroRepo = {
  async getSession() {
    const [him, me] = await Promise.all([getMainCharacter(), getMe()])
    return {
      companion: { id: him?.id ?? '', name: him?.name ?? '', avatarSeed: him?.seed ?? 0, avatarId: him?.avatarId },
      self: { avatarSeed: me?.seed ?? 4 },
      togetherMinutes: 134,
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
  async listChat() {
    return chat.map((c) => ({ ...c }))
  },
  async sendChat(text, from = 'me') {
    const now = new Date()
    const line: PomoChatLine = { id: `c${Date.now()}`, from, text, time: `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}` }
    chat.push(line)
    return line
  },
}

export default repo
