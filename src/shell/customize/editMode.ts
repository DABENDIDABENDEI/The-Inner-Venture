// 主畫面的編輯狀態：一般、編輯（圖示會晃、可以刪）、自訂外觀（打開面板改某一項）。
import { ref } from 'vue'

export type EditState = 'home' | 'edit' | 'custom'
export type CustomTab = 'style' | 'icon' | 'css'

export const editState = ref<EditState>('home')
export const selectedKey = ref<string | null>(null)
export const customTab = ref<CustomTab>('style')

export function enterEdit(): void {
  editState.value = 'edit'
  selectedKey.value = null
}

export function exitEdit(): void {
  editState.value = 'home'
  selectedKey.value = null
}

export function openCustom(key: string): void {
  selectedKey.value = key
  editState.value = 'custom'
}

export function closeCustom(): void {
  editState.value = 'edit'
  selectedKey.value = null
}
