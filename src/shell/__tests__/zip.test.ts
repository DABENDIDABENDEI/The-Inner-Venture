// @vitest-environment node
import { deflateRawSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { crc32, isZip, openZip, writeZip, ZipError } from '../backup/zip'

const files = [{ name: 'a/字.txt', data: new Blob(['你好']) }, { name: 'b.bin', data: new Blob([new Uint8Array([0, 255, 7])]) }, { name: 'empty', data: new Blob([]) }]

describe('zip', () => {
  it('寫進去的讀得回來', async () => {
    const file = await writeZip(files)
    expect(await isZip(file)).toBe(true)
    const zip = await openZip(file)
    expect(zip.names).toEqual(['a/字.txt', 'b.bin', 'empty'])
    expect(await (await zip.read('a/字.txt')).text()).toBe('你好')
    expect([...new Uint8Array(await (await zip.read('b.bin')).arrayBuffer())]).toEqual([0, 255, 7])
    expect((await zip.read('empty')).size).toBe(0)
  })
  it('下載到一半、內容壞掉的檔案會說清楚', async () => {
    const file = await writeZip(files)
    await expect(openZip(file.slice(0, file.size - 30))).rejects.toThrow(ZipError)
    const bytes = new Uint8Array(await file.arrayBuffer())
    bytes[30 + new TextEncoder().encode('a/字.txt').length] ^= 1
    await expect((await openZip(new Blob([bytes]))).read('a/字.txt')).rejects.toThrow('damaged')
    await expect((await openZip(file)).read('nope')).rejects.toThrow('missing')
  })
  it('別的工具壓縮過的也讀得到', async () => {
    const raw = new TextEncoder().encode('重複重複重複重複重複重複')
    const small = deflateRawSync(raw)
    const bytes = new Uint8Array(await (await writeZip([{ name: 'x', data: new Blob([small]) }])).arrayBuffer())
    const view = new DataView(bytes.buffer)
    const list = 30 + 1 + small.length
    view.setUint16(list + 10, 8, true)
    view.setUint32(list + 16, crc32(raw), true)
    expect(await (await (await openZip(new Blob([bytes]))).read('x')).text()).toBe('重複重複重複重複重複重複')
  })
})
