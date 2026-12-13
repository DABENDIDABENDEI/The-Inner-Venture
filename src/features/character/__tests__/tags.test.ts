import { describe, expect, it } from 'vitest'
import { splitTags } from '../composables/useCardEditor'

describe('標籤', () => {
  it('逗號、頓號、空白都能分開，去掉空的', () => {
    expect(splitTags('温柔，慢热、夜猫子 , ')).toEqual(['温柔', '慢热', '夜猫子'])
  })
  it('最多 8 個', () => {
    expect(splitTags('1,2,3,4,5,6,7,8,9,10')).toHaveLength(8)
  })
})
