export type NoteMood = 'rainy' | 'sunny' | 'cloudy' | 'starry'
export interface Note { id: string; title: string; body: string; mood: NoteMood; whisper?: string; date: string; updatedAt: number }
