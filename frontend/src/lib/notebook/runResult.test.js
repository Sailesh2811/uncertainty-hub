import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../executeCode.js', () => ({ executeCode: vi.fn() }))
vi.mock('./assets.js', () => ({ uploadBase64Png: vi.fn() }))

const { executeCode } = await import('../executeCode.js')
const { codeHash, isStale, imageSrc, programFor, runCell } = await import('./runResult.js')

describe('codeHash / isStale', () => {
  it('changes when the code changes', () => {
    expect(codeHash('print(1)')).toMatch(/^[0-9a-f]{8}$/)
    expect(codeHash('print(1)')).toBe(codeHash('print(1)'))
    expect(codeHash('print(1)')).not.toBe(codeHash('print(2)'))
  })

  it('marks a result stale only when it knows its code', () => {
    const r = { codeHash: codeHash('a = 1') }
    expect(isStale(r, 'a = 1')).toBe(false)
    expect(isStale(r, 'a = 2')).toBe(true)
    // Results saved before hashing existed are not called stale.
    expect(isStale({ output: 'x' }, 'anything')).toBe(false)
  })
})

describe('imageSrc', () => {
  it('reads both stored forms', () => {
    expect(imageSrc({ url: 'https://x.test/a.png' })).toBe('https://x.test/a.png')
    expect(imageSrc('AAAA')).toBe('data:image/png;base64,AAAA')
    expect(imageSrc('data:image/png;base64,BB')).toBe('data:image/png;base64,BB')
  })
})

describe('programFor', () => {
  it('prepends the cells above only when asked', () => {
    expect(programFor('c', { withAbove: false, above: ['a', 'b'] })).toBe('c')
    expect(programFor('c', { withAbove: true, above: ['a', 'b'] })).toBe('a\n\nb\n\nc')
  })
})

describe('runCell', () => {
  beforeEach(() => executeCode.mockReset())

  it('reports a run that never started without a lastResult', async () => {
    executeCode.mockResolvedValue({ ok: false, failed: true, stderr: 'Your free runs today are used up.', status: 402 })
    const res = await runCell('print(1)')
    expect(res).toEqual({ failed: true, message: 'Your free runs today are used up.', status: 402 })
    expect(res.lastResult).toBeUndefined()
  })

  it('uploads plots and keeps base64 when an upload fails', async () => {
    executeCode.mockResolvedValue({ ok: true, failed: false, stdout: 'hi', stderr: '', images: ['P1', 'P2'], counts: [], durationMs: 5 })
    const upload = vi.fn()
      .mockResolvedValueOnce('https://bucket.test/p1.png')
      .mockRejectedValueOnce(new Error('offline'))
    const { lastResult } = await runCell('print(1)', { noteId: 'n1', upload })
    expect(upload).toHaveBeenCalledWith('P1', 'n1')
    expect(lastResult.images).toEqual([{ url: 'https://bucket.test/p1.png' }, 'P2'])
    expect(lastResult.codeHash).toBe(codeHash('print(1)'))
    expect(lastResult.status).toBe('ok')
  })

  it('hashes the cell code, not the concatenated program', async () => {
    executeCode.mockResolvedValue({ ok: true, failed: false, stdout: '', stderr: '', images: [] })
    const { lastResult } = await runCell('y = x', { withAbove: true, above: ['x = 1'] })
    expect(executeCode).toHaveBeenCalledWith('x = 1\n\ny = x', { surface: 'notebook' })
    expect(lastResult.codeHash).toBe(codeHash('y = x'))
    expect(lastResult.withAbove).toBe(true)
  })
})
