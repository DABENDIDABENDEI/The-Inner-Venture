// 簡體有的 key 繁體一定要有，反過來也一樣；英文只有給 AI 看的提示詞可以不寫（列在 chinese-only.json）。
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

function files(dir: string, end: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name)
    return e.isDirectory() ? files(full, end) : e.name.endsWith(end) ? [full] : []
  })
}

const read = (dir: string, locale: string): Record<string, unknown> => JSON.parse(fs.readFileSync(path.join(dir, `${locale}.json`), 'utf8'))
const textOf = (tree: unknown, key: string): string => String(key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], tree))
const slotsIn = (text: string): string[] => [...new Set([...text.matchAll(/(?<!\{)\{(\w+)\}/g)].map((m) => m[1]))].sort()
const CHINESE_ONLY = JSON.parse(fs.readFileSync('tests/chinese-only.json', 'utf8')) as Record<string, string[]>

describe('語言檔', () => {
  it('畫面上用到的文字都有寫', () => {
    const known = new Set(localeDirs('src').flatMap((dir) => {
      const feature = /features[\\/]([^\\/]+)/.exec(dir)?.[1]
      return keys(JSON.parse(fs.readFileSync(path.join(dir, 'zh-CN.json'), 'utf8')), feature ?? '')
    }))
    const missing = files('src', '.vue').flatMap((file) => {
      const text = fs.readFileSync(file, 'utf8')
      if (!/\{ t\b[^}]*\} = useI18n\(\)/.test(text)) return []
      const used = [...text.matchAll(/(?<![\w.])t\(([^)]*)/g)].flatMap(([, args]) => [...args.matchAll(/'([a-z][\w-]*(?:\.[\w-]+)+)'/g)].map((m) => m[1]))
      return used.filter((key) => !known.has(key)).map((key) => `${path.basename(file)}：${key}`)
    })
    expect(missing).toEqual([])
  })
  for (const dir of localeDirs('src')) {
    it(`${dir} 簡繁 key 一致`, () => {
      const cn = keys(JSON.parse(fs.readFileSync(path.join(dir, 'zh-CN.json'), 'utf8'))).sort()
      const tw = keys(JSON.parse(fs.readFileSync(path.join(dir, 'zh-TW.json'), 'utf8'))).sort()
      expect(tw.filter((k) => !cn.includes(k)), '繁體多出來的 key').toEqual([])
      expect(cn.filter((k) => !tw.includes(k)), '繁體缺少的 key').toEqual([])
    })
    it(`${dir} 英文沒有漏翻，變數一樣`, () => {
      const [cn, en] = [read(dir, 'zh-CN'), read(dir, 'en')]
      const skip = (CHINESE_ONLY[dir.split(path.sep).join('/')] ?? []).map((k) => k.replace(/\*$/, ''))
      const [want, have] = [keys(cn), keys(en).filter(Boolean)]
      expect(have.filter((k) => !want.includes(k)), '英文多出來的 key').toEqual([])
      expect(want.filter((k) => !have.includes(k) && !skip.some((s) => (s.endsWith('.') ? k.startsWith(s) : k === s))), '英文缺少的 key').toEqual([])
      for (const k of have) expect(slotsIn(textOf(en, k)), k).toEqual(slotsIn(textOf(cn, k)))
    })
  }
})
