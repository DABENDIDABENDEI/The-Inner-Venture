import { usesServer } from '../settings'
import { publicSource } from './publicSource'
import { serverSource } from './serverSource'
import type { MusicSource } from './types'

export { askServer } from './serverSource'
export type { MusicSource, OnlineCat, Playable } from './types'
/** 填了自己的伺服器就全部走那邊，不會再問公開音源。 */
export const source = (): MusicSource => (usesServer.value ? serverSource : publicSource)
