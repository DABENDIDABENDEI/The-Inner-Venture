import { checkers } from './checkers'
import { gomoku } from './gomoku'
import { jungle } from './jungle'
import type { BoardId, Rules } from './types'
import { xiangqi } from './xiangqi'

export const RULES: Record<BoardId, Rules> = { gomoku, xiangqi, checkers, jungle }
