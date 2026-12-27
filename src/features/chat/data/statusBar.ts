// 名字下面那一行的顯示方式：每段對話各自一份，沒設過的用「套用到所有對話」時存的那份。
import { loadRepo } from '@/core/feature'
import { readSetting, writeSetting } from '@/core/storage'
import { tidyBar } from '../logic/statusBar'
import type { ChatContact, StatusBar } from '../types'
import type { ChatRepo } from './repo'

const KEY = 'chat.statusBar'

export const barOf = (contact?: Pick<ChatContact, 'statusBar'>): StatusBar => tidyBar(contact?.statusBar ?? readSetting<StatusBar | undefined>(KEY, undefined))

/** 現有的對話全部換掉，之後新開的也用這份。 */
export async function saveBarForAll(bar: StatusBar): Promise<void> {
  writeSetting(KEY, tidyBar(bar))
  const repo = await loadRepo<ChatRepo>('chat')
  for (const { contact } of await repo.listThreads()) await repo.update(contact.id, { statusBar: tidyBar(bar) })
}
