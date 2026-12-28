import { matches } from './matches'
import type { GamesRepo } from './repo'
import type { GameInfo, GuessLevel } from '../types'

const LEVELS: GuessLevel[] = [
  { no: 12, hint: '晚上会出来，掉进水里也不会湿', extra: '两个字，天上有一个', answer: '月亮' },
  { no: 13, hint: '你每天早上都赖着不想离开它', extra: '两个字，软软的', answer: '被子' },
  { no: 14, hint: '在海里慢慢飘，像在做梦', extra: '两个字，透明的', answer: '水母' },
  { no: 15, hint: '我们一起听了 520 分钟的东西', extra: '两个字', answer: '音乐' },
]
const state = { level: 12 }

const repo: GamesRepo = {
  ...matches,
  async list() {
    const games: GameInfo[] = [
      { id: 'guess', level: state.level, total: 40, best: '3 连胜', ready: true },
      { id: 'draw', level: 0, total: 0, ready: false },
      { id: 'truth', level: 0, total: 0, ready: false },
      { id: 'twenty', level: 0, total: 0, ready: false },
    ]
    return games
  },
  async progress() { return { last: 'guess', level: state.level } },
  async guessLevel(no) {
    const l = LEVELS.find((x) => x.no === no) ?? LEVELS[(no - 12) % LEVELS.length]
    return l && { ...l, no }
  },
  async finishGuess(no) { state.level = Math.max(state.level, no + 1) },
}

export default repo
