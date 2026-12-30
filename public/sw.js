// 只管系統通知：點了就回到 baby机，並打開那一頁。不快取任何檔案，更新後一定拿到新版。
self.addEventListener('install', () => { self.skipWaiting() })
self.addEventListener('activate', (event) => { event.waitUntil(self.clients.claim()) })
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const path = event.notification.data?.path ?? ''
  event.waitUntil((async () => {
    const [page] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    if (!page) return self.clients.openWindow(self.registration.scope + path)
    page.postMessage({ open: path })
    return page.focus()
  })())
})
