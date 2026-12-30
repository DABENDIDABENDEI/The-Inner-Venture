import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@/core/theme'
import { i18n } from '@/core/i18n'
import { ShellRoot, router, setupShell, watchErrors } from '@/shell'

async function start(): Promise<void> {
  await setupShell()
  watchErrors(createApp(ShellRoot)).use(createPinia()).use(i18n).use(router).mount('#app')
}

void start()
