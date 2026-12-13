// 簡體有的 key 繁體一定要有，反過來也一樣。
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

function keys(obj: unknown, prefix = ''): string[] {
  if (typeof obj !== 'object' || obj === null) return [prefix]
  return Object.entries(obj).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k))
}

function localeDirs(dir: string, acc: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory()) continue
    const full = path.join(dir, e.name)
    if (e.name === 'locales') acc.push(full)
    else localeDirs(full, acc)
  }
  return acc
}

describe('語言檔', () => {
  for (const dir of localeDirs('src')) {
    it(`${dir} 簡繁 key 一致`, () => {
      const cn = keys(JSON.parse(fs.readFileSync(path.join(dir, 'zh-CN.json'), 'utf8'))).sort()
      const tw = keys(JSON.parse(fs.readFileSync(path.join(dir, 'zh-TW.json'), 'utf8'))).sort()
      expect(tw.filter((k) => !cn.includes(k)), '繁體多出來的 key').toEqual([])
      expect(cn.filter((k) => !tw.includes(k)), '繁體缺少的 key').toEqual([])
    })
  }
})
