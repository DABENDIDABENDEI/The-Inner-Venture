import { check } from './flow'

const EVERY = 30_000
const FIRST = 6000

export default function start(): void {
  const look = (): void => { check().catch((err) => { console.warn('[diary] check failed', err) }) }
  setTimeout(look, FIRST)
  setInterval(look, EVERY)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) look() })
}
