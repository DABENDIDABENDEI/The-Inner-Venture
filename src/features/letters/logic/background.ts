import { on } from '@/core/events'
import { check, markDay } from './post'

const EVERY = 30_000
const FIRST = 7000

export default function start(): void {
  const look = (): void => { check().catch((err) => { console.warn('[letters] check failed', err) }) }
  on('companion:day', ({ characterId, n }) => { markDay(characterId, n).catch((err) => { console.warn('[letters] mark day failed', err) }) })
  setTimeout(look, FIRST)
  setInterval(look, EVERY)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) look() })
}
