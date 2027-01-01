// 短信用哪個身分。沒選過的時候，每位角色看到的是他認識的那個你；在短信首頁選過，就都用選的那個。
import { getMe, listMe, type Me } from '@/core/identity'
import { readSetting, writeSetting } from '@/core/storage'

const KEY = 'sms.me'
/** 自己選過的；沒選過，或那個身分已經刪掉，就沒有。 */
export async function chosenMe(): Promise<Me | undefined> {
  const id = readSetting(KEY, '')
  return id ? (await listMe()).items.find((p) => p.id === id) : undefined
}
/** 首頁上顯示的。 */
export const faceOfMe = async (): Promise<Me | undefined> => await chosenMe() ?? await getMe()
/** 空的就是恢復成跟著各段對話。 */
export const chooseMe = (id: string): void => writeSetting(KEY, id)
