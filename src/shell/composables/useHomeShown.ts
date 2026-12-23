// 主畫面一直留著，開 App 時只是隱藏（見 HomeHost）；這裡記它現在有沒有露出來。
import { ref } from 'vue'

export const homeShown = ref(false)
