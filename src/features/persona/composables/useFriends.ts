// 誰認識這個身分的你：看你用這個身分和誰聊過，不用另外設定。
import { onMounted, shallowRef } from 'vue'
import { listCharacters, listChats, type CharacterSummary } from '@/core/identity'

export function useFriends() {
  const friends = shallowRef<Record<string, CharacterSummary[]>>({})
  onMounted(async () => {
    try {
      const [cards, chats] = await Promise.all([listCharacters(), listChats()])
      const out: Record<string, CharacterSummary[]> = {}
      for (const { characterId, personaId } of chats) {
        const card = cards.find((c) => c.id === characterId)
        if (!card || !personaId) continue
        const list = (out[personaId] ??= [])
        if (!list.includes(card)) list.push(card)
      }
      friends.value = out
    } catch { /* 只是附帶資訊，讀不到就不顯示 */ }
  })
  return friends
}
