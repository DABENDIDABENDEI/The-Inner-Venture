// 現在能用哪些工具、每個能不能直接用。工具由各功能的 manifest `tools` 登記，功能停用就沒有。
import { installed, isUsable, type Permission } from '@/core/feature'
import { i18n } from '@/core/i18n'
import type { LinkChoices } from '@/core/links'
import { readSetting, writeSetting } from '@/core/storage'
import { computed, shallowRef } from 'vue'
import type { AgentTool } from './types'

const KEY = 'agent.permissions'
const LIMIT = 'agent.limit'
/** 一次交代的事最多問幾次 API。 */
export const LIMITS = [3, 6, 10]
const chosen = shallowRef<Record<string, Permission>>(readSetting(KEY, {}))
const most = shallowRef<number>(readSetting(LIMIT, 6))

export const allTools = computed<AgentTool[]>(() => installed.value.filter((f) => isUsable(f.id)).flatMap((f) => (f.tools ?? []).map((x) => ({ ...x, app: f.id }))))
export const permissionOf = (tool: Pick<AgentTool, 'name' | 'defaultPermission'>): Permission => chosen.value[tool.name] ?? tool.defaultPermission
export function setPermission(name: string, value: Permission): void {
  chosen.value = { ...chosen.value, [name]: value }
  writeSetting(KEY, chosen.value)
}
export const agentLimit = computed(() => (LIMITS.includes(most.value) ? most.value : 6))
export function setAgentLimit(n: number): void {
  most.value = n
  writeSetting(LIMIT, n)
}

const linkOn = (tool: AgentTool, choices: LinkChoices): boolean => {
  const chat = installed.value.find((f) => f.id === tool.app)?.chat
  const about = tool.about && chat?.knows?.find((k) => k.id === tool.about)
  const instead = tool.instead && chat?.actions?.find((a) => a.tag === tool.instead)
  return (!about || (choices[`${tool.app}/${about.id}`] ?? about.defaultOn)) && (!instead || (choices[`${tool.app}/${instead.tag}`] ?? instead.defaultOn))
}
/** 這段對話能用的：停用的不算；使用者不讓角色知道、不讓他做的那一項，相關的工具也不給。 */
export const toolsFor = (choices: LinkChoices = {}): AgentTool[] => allTools.value.filter((x) => permissionOf(x) !== 'deny' && linkOn(x, choices))
/** 改用工具做的那幾個動作先關掉，免得同一件事做兩次。 */
export const linksBeside = (tools: AgentTool[], choices: LinkChoices = {}): LinkChoices =>
  ({ ...choices, ...Object.fromEntries(tools.flatMap((x) => (x.instead ? [[`${x.app}/${x.instead}`, false]] : []))) })
export const toolLabel = (tool: Pick<AgentTool, 'label'>): string => i18n.global.t(tool.label)
