// data-look 是套組專用的標記：功能自己的元件用了會被當成換了套組，顏色就跑掉。
import { expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

it('功能裡沒有用 data-look', () => {
  const found = (fs.readdirSync('src/features', { recursive: true }) as string[])
    .filter((f) => f.endsWith('.vue') && /data-look/.test(fs.readFileSync(path.join('src/features', f), 'utf8')))
  expect(found).toEqual([])
})
