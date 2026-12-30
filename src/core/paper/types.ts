// 寫在紙上的東西共用的樣子：紙張、筆跡、墨水、紙膠帶、貼紙。加新的一種：在這裡補名字，顏色和花紋寫在 core/theme/tokens-sheet.css，名稱寫在 core 的語言檔 paper。
export const PAPERS = ['lined', 'grid', 'dot', 'plain', 'kraft', 'aged', 'night'] as const
export const HANDS = ['neat', 'round', 'loose'] as const
export const INKS = ['black', 'blue', 'crimson', 'berry', 'green', 'pencil', 'brown', 'purple', 'white', 'gold'] as const
export const TAPES = ['none', 'yellow', 'mint', 'pink', 'blue', 'gold', 'kraft'] as const
export const STICKERS = ['star', 'heart', 'moon', 'sun', 'cloud', 'rain', 'flower', 'leaf', 'coffee', 'cake', 'cat', 'note'] as const
export type Paper = (typeof PAPERS)[number]
export type Hand = (typeof HANDS)[number]
export type Ink = (typeof INKS)[number]
export type Tape = (typeof TAPES)[number]
export type Sticker = (typeof STICKERS)[number]

/** 一個人寫字的樣子。同一位角色在日記、信件裡都是同一種。 */
export interface Pen { hand: Hand; ink: Ink }
/** 一張紙的樣子。 */
export interface Sheet { paper: Paper; tape: Tape }

/** strike：寫了又劃掉。mark：畫重點。quote：別人在這幾個字旁邊寫了字，note 是第幾條。 */
export interface Piece { kind: 'text' | 'strike' | 'mark' | 'quote'; text: string; note?: string }
/** 寫在旁邊的字。quote：針對原文的哪幾個字，沒有就是寫在整頁下面。 */
export interface SideNote { id: string; quote?: string; text: string; by: string }
export interface Paragraph { pieces: Piece[]; notes: SideNote[] }
