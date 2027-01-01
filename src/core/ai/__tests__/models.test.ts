import { beforeEach, describe, expect, it } from 'vitest'
import { errorText } from '../client'
import { failureLine } from '../log'
import { createProfile, profiles, setModel, setModels } from '../profiles'

describe('一組配置存好幾個模型', () => {
  beforeEach(() => { profiles.splice(0) })

  it('換成沒存過的模型會加進去，不重複', () => {
    const p = createProfile('a')
    setModels(p.id, ['m1', ' m2 ', 'm1', ''])
    expect(p.models).toEqual(['m1', 'm2'])
    setModel(p.id, 'm3')
    setModel(p.id, 'm2')
    expect(p).toMatchObject({ model: 'm2', models: ['m1', 'm2', 'm3'] })
  })

  it('拿掉正在用的那個，就換成剩下的第一個', () => {
    const p = createProfile('a')
    setModels(p.id, ['m1', 'm2'])
    setModel(p.id, 'm2')
    setModels(p.id, ['m1'])
    expect(p.model).toBe('m1')
    setModels(p.id, [])
    expect(p.model).toBe('')
  })
})

describe('失敗的原因', () => {
  it('只留 API 說的那句話', () => {
    expect(errorText('{"error":{"message":"model not\\n found","code":404}}')).toBe('model not found')
    expect(errorText('{"error":"no credit"}')).toBe('no credit')
    expect(errorText('<html><style>a{}</style><h1>502 Bad Gateway</h1></html>')).toBe('502 Bad Gateway')
    expect(errorText('')).toBe('')
  })
  it('一行寫出狀態碼、模型和原因；連不上時不放看不懂的英文', () => {
    const at = 1
    expect(failureLine({ failures: [{ at, kind: 'http', status: 404, model: 'm1', detail: 'model not found' }] })).toBe('404 · m1 · model not found')
    expect(failureLine({ failures: [{ at, kind: 'network', model: 'm1', detail: 'TypeError: Failed to fetch' }] })).toBe('m1')
    expect(failureLine({ failures: [] })).toBe('')
  })
})
