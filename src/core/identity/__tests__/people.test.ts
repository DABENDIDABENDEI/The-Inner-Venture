import { describe, expect, it } from 'vitest'
import { countTags, findPeople, MOST_TAGS, PINNED, refile, splitTags, UNTAGGED, type Person } from '../people'

const people: Person[] = [
  { id: 'a', name: '阿海', seed: 0, note: '灯塔看守人', tags: ['温柔', '海边'], at: 10, talkedAt: 100 },
  { id: 'b', name: '小林', seed: 0, tags: ['温柔'], at: 30 },
  { id: 'c', name: '无名', seed: 0, at: 20, talkedAt: 300 },
  { id: 'd', name: 'Ryan', seed: 0, tags: ['海边'], pinned: true, at: 1 },
]
const ids = (list: Person[]): string => list.map((p) => p.id).join('')

describe('找人', () => {
  it('收藏的在最前面，其餘照選的順序排', () => {
    expect(ids(findPeople(people, {}))).toBe('dcab')
    expect(ids(findPeople(people, { sort: 'added' }))).toBe('dbca')
    expect(ids(findPeople(people, { sort: 'name' }))[0]).toBe('d')
  })
  it('名字、說明、標籤都找得到，每個詞都要符合', () => {
    expect(ids(findPeople(people, { query: '灯塔' }))).toBe('a')
    expect(ids(findPeople(people, { query: 'ryan' }))).toBe('d')
    expect(ids(findPeople(people, { query: '温柔 海边' }))).toBe('a')
    expect(ids(findPeople(people, { query: '没有这个人' }))).toBe('')
  })
  it('照標籤、收藏、沒有標籤的篩選', () => {
    expect(ids(findPeople(people, { tag: '温柔' }))).toBe('ab')
    expect(ids(findPeople(people, { tag: PINNED }))).toBe('d')
    expect(ids(findPeople(people, { tag: UNTAGGED }))).toBe('c')
  })
  it('數標籤，多的在前', () => {
    expect(countTags([...people, { id: 'e', name: '', seed: 0, tags: ['海边', '海边'] }])).toEqual([{ tag: '海边', n: 3 }, { tag: '温柔', n: 2 }])
  })
})

describe('標籤', () => {
  it('逗號、頓號、空白、井號都能分開，去掉空的和重複的', () => {
    expect(splitTags('温柔，慢热、夜猫子 , #温柔')).toEqual(['温柔', '慢热', '夜猫子'])
    expect(splitTags(Array.from({ length: 30 }, (_, i) => i).join(','))).toHaveLength(MOST_TAGS)
  })
  it('一次整理：加上、拿掉、收藏，沒提到的不動', () => {
    const a = people[0]
    expect(refile(a, { add: ['慢热'], drop: ['海边'] })).toMatchObject({ tags: ['温柔', '慢热'], name: '阿海' })
    expect(refile(a, { pinned: true })).toMatchObject({ tags: ['温柔', '海边'], pinned: true })
    expect(refile(people[2], { add: ['新'] }).tags).toEqual(['新'])
    expect(refile(people[3], {}).pinned).toBe(true)
  })
})
