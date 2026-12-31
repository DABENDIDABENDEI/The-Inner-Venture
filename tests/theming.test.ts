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

  it('樣式裡沒有寫死的顏色（顏色只能放在主題、套組、聊天裝扮和設定頁的變數檔）', () => {
    const allowed = /core\/theme\/|shell\/packs\/|features\/chat\/looks\/|components\/settings\/tokens\.css$/
    const fixed = /#[\da-f]{3,8}\b|(?:rgb|hsl)a?\(\s*\d[^)]*\)|:[^;]*(?<![\w-])(?:white|black)(?![\w-])/gi
    const offenders = files('src', ['.vue', '.css'])
      .filter((f) => !allowed.test(f.replaceAll('\\', '/')))
      .flatMap((f) => {
        const source = fs.readFileSync(f, 'utf8')
        const css = f.endsWith('.vue') ? (source.match(/<style[^>]*>[\s\S]*?<\/style>/g) ?? []).join('\n') : source
        // 註解不算；mask 只看透明度，顏色不會顯示出來。
        const visible = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(?:-webkit-)?mask(?:-image)?:[^;]*;/g, '')
        return [...visible.matchAll(fixed)].map((m) => `${f}: ${m[0]}`)
      })
    expect(offenders).toEqual([])
  })

  it('漸層沒有紫色配粉色的', () => {
    const offenders = files('src', ['.css', '.vue', '.ts', '.svg'])
      .filter((f) => !f.includes('__tests__'))
      .flatMap((f) => gradients(fs.readFileSync(f, 'utf8')).filter((g) => { const seen = hues(g); return seen.has('紫') && seen.has('粉') }).map((g) => `${f}: ${g.slice(0, 90)}`))
    expect(offenders).toEqual([])
    expect([...hues('linear-gradient(#A778B8, #F0A9CF)')]).toEqual(['紫', '粉'])
  })
})

/** 檔案裡每一段漸層：CSS 的 *-gradient(…) 和 SVG 的 <linearGradient>。 */
function gradients(source: string): string[] {
  const css = [...source.matchAll(/(?:linear|radial|conic)-gradient\(/g)].map((m) => {
    let end = m.index + m[0].length
    for (let depth = 1; depth && end < source.length; end++) depth += source[end] === '(' ? 1 : source[end] === ')' ? -1 : 0
    return source.slice(m.index, end)
  })
  return [...css, ...source.match(/<(linear|radial)Gradient\b[\s\S]*?<\/\1Gradient>/g) ?? []]
}
/** 一段漸層裡有沒有紫色、粉色；太灰的不算。 */
function hues(gradient: string): Set<string> {
  const hex = [...gradient.matchAll(/#([\da-f]{6})/gi)].map((m) => [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)))
  const rgb = [...gradient.matchAll(/rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/g)].map((m) => m.slice(1, 4).map(Number))
  return new Set([...hex, ...rgb].flatMap(([r, g, b]) => {
    const max = Math.max(r, g, b), wide = max - Math.min(r, g, b)
    if (wide < 14) return []
    const hue = (60 * (max === r ? (g - b) / wide : max === g ? 2 + (b - r) / wide : 4 + (r - g) / wide) + 360) % 360
    return hue >= 236 && hue < 290 ? ['紫'] : hue >= 290 || hue < 8 ? ['粉'] : []
  }))
}
