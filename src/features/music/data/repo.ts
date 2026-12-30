import type { HeardTrack, MusicProfile, OpenList, Queue, SearchCat, SearchResult, Together, Track, TrackList } from '../types'

export interface MusicRepo {
  search(query: string, cat: SearchCat): Promise<SearchResult>
  profile(): Promise<MusicProfile>
  lists(): Promise<TrackList[]>
  /** 打開一個列表。存過的先給存著的那一份；沒存過的網易雲歌單（id 就是 ref）當場去讀。 */
  open(id: string): Promise<OpenList>
  /** 重新從網易雲讀一次。 */
  refresh(id: string): Promise<OpenList>
  /** 把網易雲的歌單存到「歌單」裡。 */
  keep(found: OpenList): Promise<TrackList>
  /** 讀帳號的歌單，和那邊保持一樣。 */
  syncAccount(): Promise<void>
  /** 登出時拿掉帳號的歌單；貼連結加進來的留著。 */
  forgetAccount(): Promise<void>
  create(name: string, tracks?: Track[]): Promise<TrackList>
  rename(id: string, name: string): Promise<void>
  remove(id: string): Promise<void>
  /** 加到最前面；已經有的不重複加，回傳 false。 */
  add(listId: string, track: Track): Promise<boolean>
  take(listId: string, trackId: string): Promise<void>
  addFile(file: File): Promise<Track>
  /** 刪掉自己加的檔案，每個列表裡的也一起拿掉。 */
  removeFile(trackId: string): Promise<void>
  heard(): Promise<HeardTrack[]>
  note(track: Track): Promise<void>
  clearHeard(): Promise<void>
  queue(): Promise<Queue | undefined>
  saveQueue(queue: Queue): Promise<void>
  together(): Promise<Together>
  /** 和這位角色又一起聽了幾秒。 */
  addTogether(characterId: string, seconds: number, track?: Track): Promise<void>
}
