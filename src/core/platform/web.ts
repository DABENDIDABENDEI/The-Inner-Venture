import { LocateError, type Platform } from './types'
import { webInstall } from './webInstall'
import { webNotify } from './webNotify'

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
    locate() {
      return new Promise((resolve, reject) => {
        if (!navigator.geolocation) return reject(new LocateError('unavailable'))
        navigator.geolocation.getCurrentPosition(
          ({ coords }) => resolve({ lat: coords.latitude, lon: coords.longitude }),
          (err) => reject(new LocateError(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable')),
          { timeout: 15_000, maximumAge: 10 * 60_000 },
        )
      })
    },
    ...webNotify,
    ...webInstall,
    saveFile(name, blob) {
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = name
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    },
  }
}
