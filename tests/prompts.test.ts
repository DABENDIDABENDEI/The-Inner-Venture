// 提示詞接口有沒有對齊：每個接口都有名字、內建的兩組都接上了、每段提示詞的變數和登記的一樣、問 AI 的地方都用可以改的提示詞。
import fs from 'node:fs'
import path from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { installFeatures, type PromptText } from '@/core/feature'
import { i18n, loadLocale, setLocale } from '@/core/i18n'
import { CORE_SLOTS, hasSlot, slotList, unknownSlots } from '@/core/prompt'
import { CORE_TEXTS, currentText, isChanged, missingVars, originalText, saveText, textGroups, wording } from '@/core/wording'
import { builtins, fingerprint, upgrade } from '@/features/prompts/data/builtin'
import { blockName, presetName } from '@/features/prompts/logic/names'
import { FEATURES } from '@/features/registry'

const LOCALES = ['zh-CN', 'zh-TW'] as const
const has = (key: string): boolean => LOCALES.every((l) => i18n.global.te(key, l))
let texts: PromptText[] = []
beforeAll(async () => {
  await installFeatures(FEATURES)
  await loadLocale('zh-TW')
  texts = textGroups().flatMap((g) => g.items)
})

describe('聊天的提示詞接口', () => {
  it('名字不重複，不和核心的撞名，每個都有顯示名稱', () => {
    const names = slotList().map((s) => s.name)
    expect(new Set(names).size).toBe(names.length)
    expect(names).toEqual(expect.arrayContaining([...CORE_SLOTS, 'bond', 'notes']))
    for (const s of slotList()) expect(has(s.label), s.label).toBe(true)
  })
  it('內建的兩組把每個接口都放好了，沒有認不得的；卡片自帶的提示照規定自動補', () => {
    for (const p of builtins()) {
      const want = slotList().map((s) => s.name).filter((n) => !['card_system', 'card_final'].includes(n))
      expect(want.filter((n) => !hasSlot(p.blocks, n)), p.name).toEqual([])
      expect(p.blocks.flatMap((b) => unknownSlots(b.text)), p.name).toEqual([])
    }
  })
})

describe('內建的名稱', () => {
  it('英文介面顯示英文，自己改過的名稱照原樣', async () => {
    await setLocale('en')
    const shown = builtins().flatMap((p) => [presetName(p.name), ...p.blocks.map((b) => blockName(b.title))])
    expect(shown.filter((x) => /[\u3400-\u9fff]/.test(x))).toEqual([])
    expect(blockName('我自己的')).toBe('我自己的')
    await setLocale('zh-CN')
    expect(presetName('线上')).toBe('线上')
  })
})

describe('每件事的提示詞', () => {
  it('都有名稱和內文，變數和登記的一個不差，每個變數也都有名稱', () => {
    for (const x of texts) {
      expect(has(x.key), x.key).toBe(true)
      expect(has(x.label), x.label).toBe(true)
      const args = Object.fromEntries((x.vars ?? []).map((v) => [v, `<${v}>`]))
      for (const locale of LOCALES) {
        const raw = path.join('src', x.key.startsWith('prompt.') ? 'core/i18n' : `features/${x.key.split('.')[0]}`, `locales/${locale}.json`)
        const keys = x.key.startsWith('prompt.') ? x.key.split('.') : x.key.split('.').slice(1)
        const text = keys.reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], JSON.parse(fs.readFileSync(raw, 'utf8'))) as string
        const used = [...new Set([...text.replace(/{'[^']*'}/g, '').matchAll(/{(\w+)}/g)].map((m) => m[1]))]
        expect(used.filter((v) => !(v in args)), `${x.key} 用了沒登記的變數`).toEqual([])
        // 動作的說明共用一組變數，用不到可以不寫。
        if (!/Guide$/.test(x.key)) expect(Object.keys(args).filter((v) => !used.includes(v)), `${x.key} 登記了沒用到的變數`).toEqual([])
      }
      for (const v of x.vars ?? []) expect(has(`prompt.args.${v}`), `prompt.args.${v}`).toBe(true)
    }
  })
  it('不重複登記', () => {
    expect(new Set(texts.map((x) => x.key)).size).toBe(texts.length)
  })
  it('功能裡問 AI 的地方都用登記過、可以改的提示詞', () => {
    const files = fs.readdirSync('src/features', { recursive: true, encoding: 'utf8' }).filter((f) => /\.(ts|vue)$/.test(f) && !f.includes('__tests__'))
    for (const f of files) {
      const code = fs.readFileSync(path.join('src/features', f), 'utf8')
      if (/\b(askOnce|askAs|speakAs)\(/.test(code)) expect(code, `${f} 要用 wording() 拿提示詞`).toMatch(/\bwording\(/)
      for (const [, key] of code.matchAll(/\bwording\('([\w.-]+)'/g)) expect(texts.map((x) => x.key), `${f} 的 ${key} 沒登記`).toContain(key)
    }
  })
  it('改過就用改過的，變數照樣換；清空或改回一樣就是原本的', () => {
    const now = CORE_TEXTS.find((x) => x.key === 'prompt.now')!
    expect(originalText(now)).toBe('现在是 {now}。')
    saveText(now, '{now} 了 {"a":1}')
    expect(wording('prompt.now', { now: '$&三点' })).toBe('$&三点 了 {"a":1}')
    expect(missingVars(now, '几点了')).toEqual(['now'])
    expect(isChanged(now.key)).toBe(true)
    saveText(now, ` ${originalText(now)} `)
    expect(isChanged(now.key)).toBe(false)
    expect(currentText(now)).toBe('现在是 {now}。')
  })
})

describe('存著的舊提示詞組', () => {
  const old = (): Parameters<typeof upgrade>[0] => [{ id: 'p2', name: '写长文', blocks: [
    { id: 'c1', title: '叙事', role: 'system', text: '你负责描写 {{char}}。用第三人称写 300 字左右的叙事，描写动作、细节和气氛，只写 {{char}} 的言行和环境，不要替 {{user}} 做决定。', on: true },
    { id: 'c2', title: '角色卡', role: 'system', text: '{{char_card}}', on: true },
    { id: 'c3', title: '世界书', role: 'system', text: '{{worldbook}}', on: true },
    { id: 'c4', title: '使用者', role: 'system', text: '{{persona}}', on: true },
  ] }]
  it('沒改過的整組換新；改過的只換名字和模式，內容留著', () => {
    const [fresh] = upgrade(old())
    expect(fresh.name).toBe('互动模式')
    expect(fingerprint(fresh.blocks)).toBe(fingerprint(builtins()[1].blocks))
    const mine = old()
    mine[0].blocks[0].text = '我自己写的'
    const [kept] = upgrade(mine)
    expect(kept).toMatchObject({ name: '互动模式', mode: 'interact' })
    expect(kept.blocks[0].text).toBe('我自己写的')
    expect(kept.blocks[3].title).toBe('用户资料')
    expect(upgrade([kept])).toEqual([kept])
  })
  it('自己另存、取過名字的不動', () => {
    const [p] = upgrade([{ id: 'x', name: '我的', blocks: [] }])
    expect(p).toEqual({ id: 'x', name: '我的', mode: 'online', blocks: [] })
  })
})
