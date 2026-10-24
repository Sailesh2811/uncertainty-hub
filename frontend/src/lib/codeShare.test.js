import { describe, it, expect } from 'vitest'
import { encodeProgram, decodeProgram, MAX_SHARE_CHARS, shareUrlFor } from './codeShare.js'

describe('codeShare', () => {
  it('round-trips a program and its SDK through the fragment', async () => {
    const code = 'from qiskit import QuantumCircuit\nqc = QuantumCircuit(2)\nqc.h(0)\nprint("héllo ⟩")\n'
    const { fragment } = await encodeProgram(code, 'cirq')
    expect(fragment).toMatch(/^code=[A-Za-z0-9_-]+&sdk=cirq$/)
    expect(await decodeProgram(`#${fragment}`)).toEqual({ code, sdk: 'cirq' })
  })

  it('falls back to qiskit for an unknown SDK', async () => {
    const { fragment } = await encodeProgram('print(1)', 'nonsense')
    expect((await decodeProgram(fragment)).sdk).toBe('qiskit')
  })

  it('refuses a program too long for a link', async () => {
    // Random-ish text does not compress, so this overflows the cap.
    let code = ''
    let seed = 12345
    for (let i = 0; i < 20000; i++) {
      seed = (seed * 1103515245 + 12345) % 2147483648
      code += String.fromCharCode(33 + (seed % 90))
    }
    const res = await encodeProgram(code)
    expect(res.fragment).toBeUndefined()
    expect(res.error).toMatch(/too long/)
    expect(MAX_SHARE_CHARS).toBeGreaterThan(1000)
  })

  it('returns null for an empty or damaged fragment', async () => {
    expect(await decodeProgram('')).toBeNull()
    expect(await decodeProgram('#sdk=qiskit')).toBeNull()
    expect(await decodeProgram('#code=@@@not-base64')).toBeNull()
  })

  it('puts the program after the hash, never in the query', () => {
    const url = shareUrlFor('code=abc&sdk=qiskit', 'https://example.test')
    expect(url).toBe('https://example.test/compiler#code=abc&sdk=qiskit')
  })
})
