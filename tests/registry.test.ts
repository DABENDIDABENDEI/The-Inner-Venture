// 載入註冊表裡的每個功能：manifest 合法、id 不重複、工具名稱不重複、資料表都有登記。
import { describe, it, expect } from 'vitest'
import { validateFeatures } from '@/core/feature'
import { FEATURES } from '@/features/registry'

describe('功能註冊表', () => {
  it('每個 manifest 都合法', () => {
    expect(validateFeatures(FEATURES)).toEqual([])
  })

  it('每個功能都有簡體和繁體語言檔', () => {
    for (const f of FEATURES) {
      expect(f.locales?.['zh-CN'], `${f.id} 缺 zh-CN`).toBeTypeOf('function')
      expect(f.locales?.['zh-TW'], `${f.id} 缺 zh-TW`).toBeTypeOf('function')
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
