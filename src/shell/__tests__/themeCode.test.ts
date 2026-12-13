import { describe, expect, it } from 'vitest'
import { decodeTheme, encodeTheme, type ThemeSnapshot } from '../customize/themeCode'

const snap: ThemeSnapshot = {
  v: 1, name: '我的主題', mode: 'dark', global: { bc: '#FFC6DD', glow: 16, img: 'data:image/png;base64,AAAA' },
  desk: { cols: 5, iconSize: 52, gap: 10, dock: true, labels: false }, css: '.dock { gap: 18px; }',
}

describe('主題碼', () => {
  it('編碼後可以解回來（中文也行），圖片不放進去', () => {
    const back = decodeTheme(encodeTheme(snap))
    expect(back?.name).toBe('我的主題')
    expect(back?.desk.cols).toBe(5)
    expect(back?.global.bc).toBe('#FFC6DD')
    expect(back?.global.img).toBeUndefined()
  })
  it('亂碼、別的格式回傳 null', () => {
    expect(decodeTheme('hello')).toBeNull()
    expect(decodeTheme('BABY1:!!!')).toBeNull()
    expect(decodeTheme(`BABY1:${btoa('{"v":2}')}`)).toBeNull()
  })
})
