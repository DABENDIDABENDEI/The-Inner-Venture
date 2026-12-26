// 檢查一組 manifest 是否合法：id 不重複、工具名稱不重複、資料表都有登記備份設定、依賴存在。
import type { FeatureManifest } from './types'

const ID_RE = /^[a-z][a-z0-9-]*$/
const SLOT_RE = /^[a-z][a-z0-9_]*$/
const TOOL_RE = /^[a-zA-Z0-9_-]{1,64}$/

function checkOne(f: FeatureManifest, problems: string[]): void {
  if (!ID_RE.test(f.id)) problems.push(`${f.id}: id 只能用小寫英數和連字號`)
  if (f.homeIcon && !f.screens?.[f.homeIcon.screen]) problems.push(`${f.id}: homeIcon 指向不存在的畫面 ${f.homeIcon.screen}`)
  for (const t of f.tables ?? []) {
    if (t.backup === undefined || t.sync === undefined) problems.push(`${f.id}: 資料表 ${t.name} 沒登記 backup／sync`)
  }
  for (const s of f.prompts?.slots ?? []) {
    if (!SLOT_RE.test(s.name)) problems.push(`${f.id}: 提示詞接口 ${s.name} 只能用小寫英數和底線`)
  }
  for (const t of f.tools ?? []) {
    if (!TOOL_RE.test(t.name)) problems.push(`${f.id}: 工具名稱 ${t.name} 不合格式`)
  }
}

export function validateFeatures(features: FeatureManifest[]): string[] {
  const problems: string[] = []
  const ids = new Set<string>()
  const slots = new Set<string>()
  const tools = new Set<string>()
  const tables = new Set<string>()
  for (const f of features) {
    if (ids.has(f.id)) problems.push(`重複的功能 id：${f.id}`)
    ids.add(f.id)
    checkOne(f, problems)
    for (const t of f.tools ?? []) {
      if (tools.has(t.name)) problems.push(`重複的工具名稱：${t.name}`)
      tools.add(t.name)
    }
    for (const s of f.prompts?.slots ?? []) {
      if (slots.has(s.name)) problems.push(`重複的提示詞接口：${s.name}`)
      slots.add(s.name)
    }
    for (const t of f.tables ?? []) {
      if (tables.has(t.name)) problems.push(`重複的資料表：${t.name}`)
      tables.add(t.name)
    }
  }
  for (const f of features) {
    for (const dep of f.requires ?? []) {
      if (!ids.has(dep)) problems.push(`${f.id}: 依賴的功能 ${dep} 不在註冊表裡`)
    }
  }
  return problems
}
