// 裝扮存在哪：所有對話共用一份（id 是 all），有另外設的對話自己一份。
import { collection } from '@/core/storage'
import { lookImages, tidyLook, type ChatLook } from '../looks'

interface Row { id: string; look: ChatLook }
const ALL = 'all'
const looks = collection<Row>('chat_looks', [], (row) => lookImages(row.look))

/** own：這段對話有自己的一份。 */
export async function getLook(chatId: string): Promise<{ look: ChatLook; own: boolean }> {
  const rows = await looks.list()
  const mine = rows.find((r) => r.id === chatId)
  return { look: tidyLook((mine ?? rows.find((r) => r.id === ALL))?.look), own: !!mine }
}
function put(rows: Row[], id: string, look?: ChatLook): void {
  rows.splice(0, rows.length, ...rows.filter((r) => r.id !== id), ...(look ? [{ id, look }] : []))
}
/** one：只有這段；all：所有對話，這段也改回跟著；follow：這段不要自己的了。 */
export async function saveLook(chatId: string, scope: 'one' | 'all' | 'follow', look: ChatLook): Promise<void> {
  const plain = tidyLook(JSON.parse(JSON.stringify(look)) as ChatLook)
  await looks.update((rows) => {
    if (scope === 'all') put(rows, ALL, plain)
    put(rows, chatId, scope === 'one' ? plain : undefined)
  })
}
export const dropLook = (chatId: string): Promise<void> => looks.update((rows) => put(rows, chatId))
