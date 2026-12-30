// 角色手機的提示詞：更新內容時交代什麼、聊天時怎麼說他手機裡有的東西、他發現你看過手機時的反應、別人（和群裡的成員）怎麼回你用他手機發的訊息。
import type { PromptExtension } from '@/core/feature'

export const prompts: PromptExtension = {
  texts: [
    { key: 'his-phone.ai.task', label: 'his-phone.prompts.task', vars: ['user', 'since', 'now'] },
    { key: 'his-phone.ai.have', label: 'his-phone.prompts.have', vars: ['recent'] },
    { key: 'his-phone.ai.caught', label: 'his-phone.prompts.caught', vars: ['user', 'recent'] },
    { key: 'his-phone.ai.contact', label: 'his-phone.prompts.contact', vars: ['name', 'char', 'now'] },
    { key: 'his-phone.ai.inGroup', label: 'his-phone.prompts.inGroup', vars: ['char', 'text'] },
    { key: 'his-phone.links.phoneText', label: 'his-phone.prompts.phone', vars: ['recent'] },
    { key: 'his-phone.links.seenText', label: 'his-phone.prompts.seen', vars: ['user', 'time', 'recent'] },
  ],
}
