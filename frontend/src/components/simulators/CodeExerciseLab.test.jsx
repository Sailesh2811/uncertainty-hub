/**
 * @vitest-environment jsdom
 *
 * The shared code lab: it runs the program on the 'lesson' surface (the
 * coursework meter) and says whether the output is what the exercise expects.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, fireEvent, screen, waitFor, cleanup } from '@testing-library/react'

const run = vi.fn()
vi.mock('@monaco-editor/react', () => ({
  default: ({ value, onChange }) => <textarea data-testid="editor" value={value} onChange={(e) => onChange(e.target.value)} />,
}))
vi.mock('../../lib/executeCode.js', () => ({
  executeCode: (...args) => run(...args),
  SIGNED_OUT_RUN_MESSAGE: 'Sign in to run code.',
}))
vi.mock('../../lib/auth.js', () => ({ getUser: () => ({ id: 'u1' }) }))

const { default: CodeExerciseLab } = await import('./CodeExerciseLab.jsx')

const LESSON = {
  guided_experiments: [],
  simulation: {
    exercises: [
      { id: 'one', title: 'Print a sum', task: 'Print 2 + 3.', starter: 'print()', expect: ['5'], solution: 'print(2 + 3)' },
      { id: 'two', title: 'Second', task: 'Another.', starter: 'x = 1', expect: ['done'], solution: 'print("done")' },
    ],
  },
}

beforeEach(() => { cleanup(); run.mockReset() })

describe('CodeExerciseLab', () => {
  it('runs on the lesson surface and reports a match', async () => {
    run.mockResolvedValue({ ok: true, failed: false, stdout: '5\n', stderr: '', images: [], counts: [] })
    render(<CodeExerciseLab lesson={LESSON} />)
    fireEvent.change(screen.getByTestId('editor'), { target: { value: 'print(2 + 3)' } })
    fireEvent.click(screen.getByRole('button', { name: /^Run$/ }))
    await waitFor(() => expect(screen.getByRole('status').dataset.verdict).toBe('pass'))
    expect(run).toHaveBeenCalledWith('print(2 + 3)', { surface: 'lesson' })
    expect(screen.getByLabelText('Program output').textContent).toBe('5\n')
  })

  it('says when the output differs, and when the run errors', async () => {
    run.mockResolvedValueOnce({ ok: true, failed: false, stdout: '4\n', stderr: '', images: [], counts: [] })
    render(<CodeExerciseLab lesson={LESSON} />)
    fireEvent.click(screen.getByRole('button', { name: /^Run$/ }))
    await waitFor(() => expect(screen.getByRole('status').dataset.verdict).toBe('differs'))

    run.mockResolvedValueOnce({ ok: false, failed: false, stdout: '', stderr: 'NameError', images: [], counts: [] })
    fireEvent.click(screen.getByRole('button', { name: /^Run$/ }))
    await waitFor(() => expect(screen.getByRole('status').dataset.verdict).toBe('error'))
    expect(screen.getByLabelText('Error output').textContent).toBe('NameError')
  })

  it('switches between exercises, each starting from its own starter', () => {
    render(<CodeExerciseLab lesson={LESSON} />)
    expect(screen.getByTestId('editor').value).toBe('print()')
    fireEvent.click(screen.getByRole('button', { name: '2. Second' }))
    expect(screen.getByTestId('editor').value).toBe('x = 1')
  })
})
