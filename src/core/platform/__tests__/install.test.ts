import { describe, expect, it, vi } from 'vitest'
import { wayOf, webInstall } from '../webInstall'

describe('加到主畫面', () => {
  it('看瀏覽器給不同的步驟；在別的 App 裡要先換瀏覽器', () => {
    expect(wayOf('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0) Safari')).toBe('ios')
    expect(wayOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari', 5)).toBe('ios')
    expect(wayOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari')).toBe('menu')
    expect(wayOf('Mozilla/5.0 (Linux; Android 16) Chrome/140')).toBe('menu')
    expect(wayOf('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0) MicroMessenger/8.0')).toBe('app')
    expect(wayOf('Mozilla/5.0 (Linux; Android 16) Line/15.0')).toBe('app')
  })
  it('瀏覽器準備好才能直接裝，一個事件只用一次', async () => {
    const changed = vi.fn()
    const off = webInstall.onInstallChange(changed)
    expect(webInstall.installWay()).toBe('menu')
    expect(await webInstall.install()).toBe(false)
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: vi.fn(async () => {}), userChoice: Promise.resolve({ outcome: 'accepted' }) })
    window.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(webInstall.installWay()).toBe('ask')
    expect(await webInstall.install()).toBe(true)
    expect(event.prompt).toHaveBeenCalledTimes(1)
    expect(webInstall.installWay()).toBe('menu')
    window.dispatchEvent(new Event('appinstalled'))
    expect(webInstall.installWay()).toBe('done')
    expect(changed).toHaveBeenCalledTimes(3)
    off()
  })
})
