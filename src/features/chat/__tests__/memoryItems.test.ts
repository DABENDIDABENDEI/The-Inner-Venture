import { describe, expect, it } from 'vitest'
import { duplicates, fromText, suggested } from '../logic/memoryItems'

describe('chat memory collection', () => {
  it('keeps old rows and their metadata when suggestions or bulk edits arrive', () => {
    const rows = fromText(Array.from({ length: 300 }, (_, i) => 'line ' + i).join('\n'), [])
    const pasted = fromText('first\nsecond', [], 'me')
    expect(pasted[0]?.at).toBe(pasted[1]?.at)
    expect(rows[0]?.at).toBeUndefined()
    const incoming = suggested('line 2\nnew\nnew', rows)
    expect(incoming).toHaveLength(1)
    expect(incoming[0]?.by).toBe('him')
    const edited = fromText('new\nline 2\nchanged', [...rows, ...incoming], 'me')
    expect(edited[0]).toEqual(incoming[0])
    expect(edited[1]).toEqual(rows[2])
    expect(edited[2]?.by).toBe('me')
    expect(rows).toHaveLength(300)
  })

  it('groups only identical rows and keeps a separate identity per copy', () => {
    const rows = fromText('one\n two \none\nonly', [])
    expect(duplicates(rows).map(r => r.text)).toEqual(['one', 'one'])
    expect(new Set(rows.map(r => r.id)).size).toBe(4)
  })
})
