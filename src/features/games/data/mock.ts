import { matches } from './matches'
import { rounds } from './rounds'
import type { GamesRepo } from './repo'

const repo: GamesRepo = { ...matches, ...rounds }

export default repo
