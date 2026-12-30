import { computed, nextTick, shallowRef } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { usePicking } from '../composables/usePicking'
import { replay, type Move } from '../logic/boards'

describe('拿起一顆棋', () => {
  it('對方這時說話不會放下；棋盤變了才放下', async () => {
    const moves = shallowRef<Move[]>([])
    const play = vi.fn(async (_: Move) => undefined)
    const { picked, targets, tap } = usePicking('xiangqi', computed(() => replay('xiangqi', moves.value)), computed(() => true), play)
    tap(82)
    expect([picked.value, targets.value.length]).toEqual([82, 2])
    moves.value = [...moves.value]
    await nextTick()
    expect(picked.value).toBe(82)
    moves.value = [{ from: 58, to: 49 }]
    await nextTick()
    expect(picked.value).toBeUndefined()
    expect(play).not.toHaveBeenCalled()
  })
})
