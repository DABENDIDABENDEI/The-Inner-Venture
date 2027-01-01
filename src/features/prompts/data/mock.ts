// 內建兩組提示詞。改過之後存在 IndexedDB，正在用哪一組存在設定裡。
import { collection, newId, readSetting, writeSetting } from '@/core/storage'
import type { PromptsRepo } from './repo'
import type { PromptPreset } from '../types'
import { presetName } from '../logic/names'
import { builtin, builtins, upgrade } from './builtin'

const saved = collection('prompt_presets', builtins(), () => undefined)
/** 每次讀寫都先換成新版，之後的程式只看得到新的樣子。 */
const db = {
  list: async () => upgrade(await saved.list()),
  update: <R>(run: (rows: PromptPreset[]) => R): Promise<R> => saved.update((rows) => { rows.splice(0, rows.length, ...upgrade(rows)); return run(rows) }),
}
const KEY = 'prompts.active'

const repo: PromptsRepo = {
  async list() {
    const rows = await db.list()
    const saved = readSetting(KEY, 'p1')
    return { presets: rows, activeId: rows.some((p) => p.id === saved) ? saved : rows[0].id, names: Object.fromEntries(rows.map((p) => [p.id, presetName(p.name)])) }
  },
  savePreset(p) {
    const copy: PromptPreset = JSON.parse(JSON.stringify(p))
    return db.update((rows) => {
      const i = rows.findIndex((x) => x.id === p.id)
      if (i < 0) throw new Error('Missing preset')
      rows[i] = copy
    })
  },
  copyPreset(id, name) {
    return db.update((rows) => {
      const src = rows.find((p) => p.id === id) ?? rows[0]
      const copy: PromptPreset = { ...src, id: newId(), name, blocks: src.blocks.map((x) => ({ ...x, id: newId() })) }
      rows.push(copy)
      return copy.id
    })
  },
  removePreset(id) {
    return db.update((rows) => {
      const i = rows.findIndex((p) => p.id === id)
      if (i >= 0 && rows.length > 1) rows.splice(i, 1)
    })
  },
  restore(id) {
    return db.update((rows) => {
      const i = rows.findIndex((p) => p.id === id)
      const fresh = builtin(id)
      if (i >= 0 && fresh) rows[i] = { ...fresh, name: rows[i].name }
    })
  },
  async setActive(id) { writeSetting(KEY, id) },
}

export default repo
