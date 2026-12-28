// 點棋盤：先點自己的棋，再點要去的位置；五子棋直接點就放。
import { computed, ref, watch, type ComputedRef } from 'vue'
import { RULES, type BoardId, type Move, type Played } from '../logic/boards'

export function usePicking(game: BoardId, now: ComputedRef<Played>, myTurn: ComputedRef<boolean>, play: (move: Move) => Promise<void>) {
  const picked = ref<number>()
  const legal = computed(() => (myTurn.value ? RULES[game].moves(now.value.cells, now.value.turn) : []))
  const targets = computed(() => (picked.value === undefined ? [] : legal.value.filter((m) => m.from === picked.value).map((m) => m.to)))
  watch(now, () => { picked.value = undefined })
  function tap(cell: number): void {
    const move = legal.value.find((m) => m.to === cell && m.from === picked.value)
    if (move) { picked.value = undefined; void play(move) } else {
      const mine = now.value.cells[cell] * now.value.turn > 0 && legal.value.some((m) => m.from === cell)
      picked.value = mine && picked.value !== cell ? cell : undefined
    }
  }
  return { picked, targets, tap }
}
