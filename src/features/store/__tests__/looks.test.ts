import { reactive } from 'vue'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { registerMessages, setLocale } from '@/core/i18n'
import { lookShelf, type LookPlace } from '@/core/theme'
import zhCN from '../locales/zh-CN.json'
import { tools } from '../agent'
import { chat } from '../chat'
import { findLook, findPlaces, wearing } from '../logic/looks'

const now = reactive<Record<LookPlace, string>>({ home: 'plain', chat: 'plain', apps: 'plain' })
const LOOKS = [['plain', '纯色'], ['dream', '梦核'], ['cottage', '楼下小屋'], ['wash', '墨与色块'], ['blob', '细线色块']].map(([id, name]) => ({ id, name, mine: false }))
const ctx = { characterId: 'c1', userName: '小猫' } as never
const say = (text: string) => chat.actions![0].run(text, ctx)

beforeAll(async () => {
  registerMessages('zh-CN', { store: zhCN })
  await setLocale('zh-CN')
  lookShelf.value = { list: () => LOOKS, at: (p) => now[p], use: (id, places) => { for (const p of places) now[p] = id }, preview: {}, stage: {} }
})
beforeEach(() => { Object.assign(now, { home: 'plain', chat: 'plain', apps: 'plain' }) })

describe('角色替使用者換美化包', () => {
  it('名稱照抄、加了引號、少寫幾個字都認得；分不清是哪一套就不猜', () => {
    expect(findLook('梦核')?.id).toBe('dream')
    expect(findLook('「楼下小屋」')?.id).toBe('cottage')
    expect(findLook('小屋')?.id).toBe('cottage')
    expect(findLook('色块')).toBeUndefined()
    expect(findLook('')).toBeUndefined()
  })
  it('地方可以寫一個或幾個，沒寫就是全部', () => {
    expect(findPlaces('聊天')).toEqual(['chat'])
    expect(findPlaces('桌面、其他App')).toEqual(['home', 'apps'])
    expect(findPlaces()).toEqual(['home', 'chat', 'apps'])
  })
  it('換了什麼就說什麼；本來就是那一套不再換', async () => {
    expect(await say('梦核')).toBe('更换了美化包：梦核')
    expect(now).toEqual({ home: 'dream', chat: 'dream', apps: 'dream' })
    expect(await say('梦核')).toBe(false)
    expect(await say('楼下小屋｜聊天')).toBe('更换了聊天的美化包：楼下小屋')
    expect(wearing()).toBe('桌面「梦核」，聊天「楼下小屋」，其他 App「梦核」')
    expect(await say('没有这一套')).toBe(false)
  })
  it('他看得到現在用哪一套、有哪些可以換', async () => {
    expect(await chat.actions![0].state!(ctx)).toBe('现在：纯色。可以换：纯色、梦核、楼下小屋、墨与色块、细线色块')
  })
  it('Agent 模式寫錯名稱時給清單，不亂換', async () => {
    const wrong = await tools[0].run({ name: '海边' }, ctx)
    expect(typeof wrong === 'object' && wrong.text).toContain('梦核、楼下小屋')
    expect(now.home).toBe('plain')
    await tools[0].run({ name: '梦核', where: '桌面' }, ctx)
    expect(now).toEqual({ home: 'dream', chat: 'plain', apps: 'plain' })
  })
})
