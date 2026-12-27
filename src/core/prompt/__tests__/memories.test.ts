import { expect, it } from 'vitest'
import { memoryText } from '../memories'

it('preserves legacy memory and checks only the latest six messages for explicit topics', () => {
  expect(memoryText({ memory: 'old\nnote' }, [])).toBe('old\nnote')
  const contact = { memory: 'old', memoryItems: [
    { id: '1', text: 'always' },
    { id: '2', text: 'raincoat', keywords: ['RAIN', '下雨'] },
  ] }
  expect(memoryText(contact, [])).toBe('always')
  expect(memoryText(contact, [{ text: 'rain' }])).toBe('always\nraincoat')
  expect(memoryText(contact, [{ text: '下雨' }, ...Array(6).fill({ text: 'sun' })])).toBe('always')
})
