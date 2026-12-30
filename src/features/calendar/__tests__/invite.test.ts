// 約定：讀得懂日期和時間、沒寫提醒就照有沒有時間補上、過去的日期和看不懂的約不成。
import { expect, it } from 'vitest'
import { readDateInvite } from '../invite'

const TODAY = '2027-01-05'
it('有時間的提前十分鐘提醒，沒時間的當天早上提醒', () => {
  expect(readDateInvite('2027-01-08 19:30 一起看电影', TODAY)).toMatchObject({ date: '2027-01-08', time: '19:30', name: '一起看电影', remind: 10 })
  const day = readDateInvite('2027-01-09 去海边', TODAY)
  expect(day).toMatchObject({ date: '2027-01-09', name: '去海边', remind: 0 })
  expect(day?.time).toBeUndefined()
})
it('過去的日期、沒有日期的約不成', () => {
  expect(readDateInvite('2026-12-01 看电影', TODAY)).toBeUndefined()
  expect(readDateInvite('周末去看电影吧', TODAY)).toBeUndefined()
})
