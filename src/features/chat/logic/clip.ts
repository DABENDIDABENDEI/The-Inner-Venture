import { newId, stageImage } from '@/core/storage'

/** 你錄的聲音先放在記憶體，訊息存好時才一起寫進資料庫。 */
export function keepClip(audio: Blob): { id: string; release: () => void } {
  const id = newId()
  return { id, release: stageImage(id, audio) }
}
