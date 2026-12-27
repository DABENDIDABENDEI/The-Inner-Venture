import { platform } from '@/core/platform'

/** 聊天輸入框的 Enter：電腦上送出、Shift+Enter 換行；手機上一律換行。正在選字時不送。 */
export function useSendKey(send: () => void) {
  return (e: KeyboardEvent): void => {
    if (e.key !== 'Enter' || e.shiftKey || !platform.hasHover || e.isComposing) return
    e.preventDefault()
    send()
  }
}
