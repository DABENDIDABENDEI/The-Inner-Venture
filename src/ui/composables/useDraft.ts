import { computed, ref } from 'vue'

/** 記住表單打開時的樣子，之後比對有沒有改過。表單填好初始值後呼叫 mark()。 */
export function useDraft(source: () => unknown) {
  const snapshot = () => JSON.stringify(source())
  const saved = ref(snapshot())
  return {
    dirty: computed(() => snapshot() !== saved.value),
    mark: () => { saved.value = snapshot() },
  }
}
