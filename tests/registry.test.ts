// 載入註冊表裡的每個功能：manifest 合法、id 不重複、工具名稱不重複、資料表都有登記。
import fs from 'node:fs'
import path from 'node:path'
import { describe, it, expect } from 'vitest'
import { validateFeatures } from '@/core/feature'
import { FEATURES } from '@/features/registry'

describe('功能註冊表', () => {
  it('每個 manifest 都合法', () => {
    expect(validateFeatures(FEATURES)).toEqual([])
  })

  it('每個功能都有簡體、繁體和英文語言檔', () => {
    for (const f of FEATURES) {
      expect(f.locales?.['zh-CN'], `${f.id} 缺 zh-CN`).toBeTypeOf('function')
      expect(f.locales?.['zh-TW'], `${f.id} 缺 zh-TW`).toBeTypeOf('function')
      expect(f.locales?.en, `${f.id} 缺 en`).toBeTypeOf('function')
    }
  })

  it('每個會保存的東西都登記在 tables 裡，備份才不會漏掉', () => {
    for (const f of FEATURES) {
      const dir = path.join('src/features', f.id)
      const code = fs.readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((x) => x.endsWith('.ts')).map((x) => fs.readFileSync(path.join(dir, x), 'utf8')).join('\n')
      const saved = [...code.matchAll(/\bcollection(?:<[^(]*>)?\(\s*(['"`])(\w+)/g)].map((m) => m[2])
      expect(saved.length, `${f.id}：collection() 的名字要直接寫成字串`).toBe([...code.matchAll(/\bcollection(?:<[^(]*>)?\(/g)].length)
      for (const name of saved) expect(f.tables?.map((x) => x.name), `${f.id} 的 ${name} 沒登記`).toContain(name)
    }
  })

  it('validateFeatures 抓得到重複 id 和缺少的依賴', () => {
    const problems = validateFeatures([
      { id: 'a', name: 'a', icon: 'book' },
      { id: 'a', name: 'a', icon: 'book', requires: ['ghost'] },
    ])
    expect(problems.some((p) => p.includes('重複的功能 id'))).toBe(true)
    expect(problems.some((p) => p.includes('ghost'))).toBe(true)
  })
})
