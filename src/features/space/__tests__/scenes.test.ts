import { describe, expect, it } from 'vitest'
import { SCENES, plainScene, sceneOf } from '../logic/scenes'

describe('用文字寫的照片配哪張小圖', () => {
  it('照畫面裡有什麼挑，簡體繁體都認得', () => {
    expect(sceneOf('路灯刚亮，月亮很低')).toBe('night')
    expect(sceneOf('窗台上的三盆葉子')).toBe('plant')
    expect(sceneOf('退潮后的沙滩')).toBe('sea')
    expect(sceneOf('老街轉角的樓')).toBe('town')
  })
  it('兩種都有時選主角', () => {
    expect(sceneOf('桌上一只表情疲惫的水獭')).toBe('animal')
    expect(sceneOf('冰箱第二层，两个布丁并排，便利贴上写着字')).toBe('food')
    expect(sceneOf('雨打在窗上')).toBe('rain')
  })
  it('「星期」不是星星；看不出來時也有圖，而且每次一樣', () => {
    expect(sceneOf('星期三的公园')).toBe('plant')
    expect(sceneOf('嗯')).toBe(sceneOf('嗯'))
    for (const n of [0, 1, 5, 99]) expect(SCENES).toContain(plainScene(n))
  })
})
