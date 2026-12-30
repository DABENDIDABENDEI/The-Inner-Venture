// 錢包寫給角色看的幾段，都可以在提示詞 App 改。發紅包、送禮物、收不收的說明是動作的 guide，自動登記。
import type { PromptExtension } from '@/core/feature'

export const prompts: PromptExtension = {
  texts: [
    { key: 'wallet.links.knowText', label: 'wallet.prompts.knowText', vars: ['user'] },
    { key: 'wallet.links.balance', label: 'wallet.prompts.balance', vars: ['n'] },
    { key: 'wallet.links.open', label: 'wallet.prompts.open', vars: ['user', 'list'] },
    { key: 'wallet.links.wait', label: 'wallet.prompts.wait', vars: ['user', 'name', 'text', 'n'] },
    { key: 'wallet.links.waitAsk', label: 'wallet.prompts.waitAsk', vars: ['user', 'name', 'text', 'n'] },
    { key: 'wallet.links.grabbed', label: 'wallet.prompts.grabbed', vars: ['list'] },
  ],
}
