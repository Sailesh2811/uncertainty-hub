/**
 * @vitest-environment jsdom
 *
 * Notebook code blocks — the signed-out path.
 *
 * `executeCode.test.js` pins the transport (the Authorization header that was
 * missing). This file pins the half that lives in the component: a signed-out
 * visitor must not reach the network at all, and must not have the result
 * written into the note.
 *
 * That second part is the subtle one. `lastResult` is persisted with the note,
 * so putting "you are not signed in" there stores a fake execution failure in
 * the user's document — it renders in the red output panel as though the code
 * had crashed, and it is still there after they sign in and reload.
 *
 * Monaco is stubbed: it needs a real layout engine, and none of it is under
 * test here.
 */

// Explicit React import: this is the only .test.jsx in the suite, and the test
// transform here uses the classic runtime, so JSX needs React in scope.
import React from 'react'
// fireEvent rather than user-event: the latter isn't a dependency of this
// project, and a click on a plain button doesn't need its input simulation.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const navigateSpy = vi.fn()

// Capture the Ctrl+Enter handler CodeBlock registers on mount. That keybinding
// is a second, invisible entry point to run() — replacing the Run button in the
// toolbar does not disable it — which is why the guard lives inside run() and
// not only in the markup.
let monacoRunCommand = null
vi.mock('@monaco-editor/react', () => ({
  default: ({ value, onMount }) => {
    onMount?.(
      { addCommand: (_keys, handler) => { monacoRunCommand = handler } },
      { KeyMod: { CtrlCmd: 1 }, KeyCode: { Enter: 2 } },
    )
    return <textarea data-testid="editor" readOnly value={value} />
  },
}))
vi.mock('react-router-dom', () => ({ useNavigate: () => navigateSpy }))
vi.mock('../../lib/editorTheme.js', () => ({
  useMonacoTheme: () => ({ beforeMount: undefined, theme: 'vs' }),
}))
vi.mock('../../lib/notebook/notebookStore.js', () => ({ readCompilerDraft: () => null }))
vi.mock('./ui/toast.js', () => ({ toastSuccess: vi.fn(), toastError: vi.fn() }))
// The allowance line reads /api/billing; keep the suite off the network.
vi.mock('../compiler/useRunAllowance.js', () => ({
  useRunAllowance: () => ({ allowance: null, refresh: () => {} }),
}))

const executeCodeMock = vi.fn()
vi.mock('../../lib/executeCode.js', () => ({
  executeCode: (...args) => executeCodeMock(...args),
  SIGNED_OUT_RUN_MESSAGE: 'Sign in to run code — execution happens on the server.',
}))

let sessionUser = { id: 'user-1' }
vi.mock('../../lib/useSessionUser.js', () => ({ useSessionUser: () => sessionUser }))

const { toastError } = await import('./ui/toast.js')
const { default: CodeBlock } = await import('./CodeBlock.jsx')

const block = { id: 'b1', type: 'code', framework: 'qiskit', code: 'print(1)', lastResult: null }

function renderBlock() {
  const onChange = vi.fn()
  render(<CodeBlock block={block} onChange={onChange} />)
  return onChange
}

// This project runs vitest without `globals`, so Testing Library never gets to
// register its own afterEach — without this, renders pile up in the same
// document and every query finds duplicates.
afterEach(cleanup)

beforeEach(() => {
  vi.clearAllMocks()
  monacoRunCommand = null
  sessionUser = { id: 'user-1' }
  executeCodeMock.mockResolvedValue({
    ok: true, failed: false, stdout: 'ok', stderr: '', images: [], durationMs: 5,
  })
})

describe('signed in', () => {
  it('runs the block and stores the result on the note', async () => {
    const onChange = renderBlock()

    fireEvent.click(screen.getByRole('button', { name: /^run$/i }))

    await waitFor(() => expect(onChange).toHaveBeenCalled())
    expect(executeCodeMock).toHaveBeenCalledWith('print(1)', { surface: 'notebook' })
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ lastResult: expect.objectContaining({ status: 'ok', output: 'ok' }) }),
    )
  })

  it('keeps the last output when a run never starts, and says why', async () => {
    // A request that failed (expired session, out of runs, offline) is not a
    // result. Writing our sentence into lastResult replaced the last good
    // output, the one the learner was writing up, and saved that with the note.
    executeCodeMock.mockResolvedValue({
      ok: false, failed: true, stdout: '', stderr: 'Your session has expired. Sign in again to run code.',
      images: [], durationMs: null, status: 401,
    })
    const onChange = renderBlock()

    fireEvent.click(screen.getByRole('button', { name: /^run$/i }))

    // The message has to name the session, not the status code: "Server
    // error (401)" sends them hunting for a backend fault.
    await waitFor(() => expect(toastError).toHaveBeenCalledWith(expect.stringMatching(/session has expired/i)))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('stores which code produced the result', async () => {
    const onChange = renderBlock()
    fireEvent.click(screen.getByRole('button', { name: /^run$/i }))
    await waitFor(() => expect(onChange).toHaveBeenCalled())
    const { lastResult } = onChange.mock.calls.at(-1)[0]
    expect(lastResult.codeHash).toMatch(/^[0-9a-f]{8}$/)
  })
})

describe('signed out', () => {
  beforeEach(() => { sessionUser = null })

  it('offers sign-in instead of Run', () => {
    renderBlock()

    expect(screen.queryByRole('button', { name: /^run$/i })).toBeNull()
    expect(screen.getByRole('button', { name: /sign in to run/i })).toBeTruthy()
  })

  it('sends the visitor to sign-in, preserving where they were', () => {
    renderBlock()

    fireEvent.click(screen.getByRole('button', { name: /sign in to run/i }))

    expect(navigateSpy).toHaveBeenCalledWith(expect.stringContaining('/login?next='))
    expect(executeCodeMock).not.toHaveBeenCalled()
  })

  it('blocks the Ctrl+Enter shortcut too, and does not write to the note', async () => {
    const onChange = renderBlock()
    expect(monacoRunCommand).toBeTypeOf('function') // the binding is registered

    await monacoRunCommand()

    expect(executeCodeMock).not.toHaveBeenCalled()
    // The critical part: nothing is persisted. Writing this into `lastResult`
    // would store a fake execution failure in the user's document, still there
    // after they sign in and reload.
    expect(onChange).not.toHaveBeenCalled()
    expect(toastError).toHaveBeenCalledWith(expect.stringMatching(/sign in/i))
  })
})
