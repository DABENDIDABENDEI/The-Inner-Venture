// 美化的公開介面：掛鉤都真的存在；App 的樣式都放在 @layer 裡，而且不准用 !important。
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { PUBLIC_PARTS } from '@/core/theme'

function files(dir: string, ext: string[], acc: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name)
    if (e.isDirectory()) files(full, ext, acc)
    else if (ext.some((x) => e.name.endsWith(x))) acc.push(full)
  }
  return acc
}

const vueFiles = files('src', ['.vue'])
const allSource = vueFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n')

describe('美化掛鉤', () => {
  for (const part of PUBLIC_PARTS) {
    it(`data-part="${part}" 出現在某個元件裡`, () => {
      expect(allSource.includes(`data-part="${part}"`)).toBe(true)
    })
  }
})

describe('樣式規則', () => {
  it('沒有 !important', () => {
    const offenders = files('src', ['.vue', '.css']).filter((f) => fs.readFileSync(f, 'utf8').includes('!important'))
    expect(offenders).toEqual([])
  })

  it('每個 <style> 都包在 @layer 裡', () => {
    const offenders = vueFiles.filter((f) => {
      const blocks = fs.readFileSync(f, 'utf8').match(/<style[^>]*>([\s\S]*?)<\/style>/g) ?? []
      return blocks.some((b) => !/^<style[^>]*>\s*@layer (components|features) \{/.test(b))
    })
    expect(offenders).toEqual([])
  })
})
