import type { Engine, VoiceKind } from '../types'
import { minimax } from './minimax'
import { openai } from './openai'
import { system } from './system'

export const ENGINES: Record<VoiceKind, Engine> = { system, openai, minimax }
