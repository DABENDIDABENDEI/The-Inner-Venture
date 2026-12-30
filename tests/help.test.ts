// 幫助內容：每個功能都要有，而且提到的按鈕和頁面名稱要真的存在。改了介面文字卻忘了改說明時，這裡會擋下來。
import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FEATURES } from '@/features/registry'

type Tree = { [key: string]: string | Tree }
interface Help { intro: string; tips: string; faq: Record<string, { q: string; a: string }> }
const read = (path: string): Tree => JSON.parse(fs.readFileSync(path, 'utf8')) as Tree
const leaves = (tree: Tree | string): string[] => (typeof tree === 'string' ? [tree] : Object.values(tree).flatMap(leaves))
const SHELL = ['about', 'home', 'settings', 'api', 'backup', 'storage', 'studio', 'maker']
/** 說明裡會提到、但畫面上是符號或角色名字的。 */
const SYMBOLS = ['+', '⊕', '✓', '他']
/** 內建提示詞組的名字，寫在資料裡，不在語言檔。 */
const PRESETS = ['线上', '互动模式', '線上', '互動模式']

describe.each(['zh-CN', 'zh-TW'])('幫助內容 %s', (locale) => {
  const shell = read(`src/shell/locales/${locale}.json`).shell as Tree
  const features = Object.fromEntries(FEATURES.map((f) => [f.id, read(`src/features/${f.id}/locales/${locale}.json`)]))
  const topics: [string, Help][] = [
    ...FEATURES.map((f): [string, Help] => [f.id, features[f.id].help as unknown as Help]),
    ...SHELL.map((id): [string, Help] => [id, (shell[id] as Tree).help as unknown as Help]),
  ]
  /** 介面上所有的文字（不含說明本身）。 */
  const withoutHelp = (tree: Tree): Tree => Object.fromEntries(Object.entries(tree).filter(([key]) => key !== 'help'))
  const labels = new Set([
    ...Object.values(features).flatMap((x) => leaves(withoutHelp(x))),
    ...Object.values(shell).flatMap((x) => leaves(typeof x === 'string' ? x : withoutHelp(x))),
    ...leaves(shell.help), ...leaves(read(`src/core/i18n/locales/${locale}.json`)),
  ].map((x) => x.replace(/ · \{n\}$/, '')))

  it.each(topics)('%s：有介紹、用法和常見問題', (_, help) => {
    expect(help?.intro).toBeTruthy()
    expect(help.tips).toBeTruthy()
    const faq = Object.values(help.faq ?? {})
    expect(faq.length).toBeGreaterThan(1)
    for (const { q, a } of faq) expect(q && a).toBeTruthy()
  })
  it.each(topics)('%s：提到的名稱都在介面上', (_, help) => {
    const text = [help.tips, ...Object.values(help.faq).flatMap(({ q, a }) => [q, a])].join('\n')
    const named = [...text.matchAll(/「([^」]+)」/g)].map((m) => m[1])
    expect(named.filter((n) => !labels.has(n) && ![...SYMBOLS, ...PRESETS].includes(n))).toEqual([])
  })
})
