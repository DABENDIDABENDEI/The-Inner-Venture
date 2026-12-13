import type { WorldbookRepo } from './repo'
import type { WorldBook, WorldEntry } from '../types'

const e = (id: string, title: string, keys: string[], content: string, always = false): WorldEntry => ({ id, title, keys, content, on: true, always })
const books: WorldBook[] = [
  {
    id: 'b1', name: '下雨的城市', note: '你们住的地方', on: true, entries: [
      e('e1', '城市', ['城市', '这里'], '一座一年有两百天在下雨的海边城市。路灯是蓝色的，晚上很安静。', true),
      e('e2', '水族馆', ['水族馆', '水母'], '城市东边的老水族馆，最里面有一整面墙的水母。他们第一次约会在这里。'),
      e('e3', '蓝色的伞', ['伞', '下雨'], '他送你的蓝色长柄伞，伞柄上刻着一条小鱼。'),
    ],
  },
  {
    id: 'b2', name: '读书会', note: '每周三晚上', on: true, entries: [
      e('e4', '成员', ['读书会', '小林'], '小林、阿青、和你。小林负责找书，也负责迟到。'),
    ],
  },
  { id: 'b3', name: '猫咪设定', note: '暹罗的小习惯', on: false, entries: [e('e5', '暹罗', ['暹罗', '猫'], '只在下午三点晒太阳，讨厌吹风机。')] },
]
const clone = (b: WorldBook): WorldBook => ({ ...b, entries: b.entries.map((x) => ({ ...x, keys: [...x.keys] })) })

const repo: WorldbookRepo = {
  async list() { return books.map(clone) },
  async get(id) {
    const b = books.find((x) => x.id === id)
    return b && clone(b)
  },
  async setBookOn(id, on) {
    const b = books.find((x) => x.id === id)
    if (b) b.on = on
  },
  async saveEntry(bookId, input) {
    const b = books.find((x) => x.id === bookId)
    if (!b) throw new Error('book not found')
    const old = input.id ? b.entries.find((x) => x.id === input.id) : undefined
    if (old) {
      Object.assign(old, input)
      return { ...old }
    }
    const entry: WorldEntry = { ...input, id: `e${Date.now()}` }
    b.entries.push(entry)
    return { ...entry }
  },
  async removeEntry(bookId, entryId) {
    const b = books.find((x) => x.id === bookId)
    if (b) b.entries = b.entries.filter((x) => x.id !== entryId)
  },
}

export default repo
