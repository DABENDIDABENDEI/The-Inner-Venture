import type { Platform } from './types'

export function createWebPlatform(): Platform {
  const hasHover = typeof matchMedia === 'function' && matchMedia('(hover: hover)').matches
  return {
    kind: 'web',
    isNative: false,
    hasHover,
    supports: {
      backgroundRun: false,
      localNotification: typeof Notification !== 'undefined',
      share: typeof navigator !== 'undefined' && 'share' in navigator,
      haptics: typeof navigator !== 'undefined' && 'vibrate' in navigator,
    },
    vibrate(ms = 10) {
      if ('vibrate' in navigator) navigator.vibrate(ms)
    },
    async requestPersistentStorage() {
      if (!navigator.storage?.persist) return false
      return navigator.storage.persist()
    },
  }
}
