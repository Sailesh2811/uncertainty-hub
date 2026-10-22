/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import OpenQuestionNote from './OpenQuestionNote.jsx'

describe('OpenQuestionNote', () => {
  beforeEach(() => { cleanup(); localStorage.clear() })

  it('keeps a note per lesson and question across a remount, and says it is not scored', () => {
    const first = render(<OpenQuestionNote lessonId="quantum_networking" index={1} />)
    const box = screen.getByLabelText(/your take/i)
    expect(screen.getByText(/not scored/i)).toBeTruthy()
    fireEvent.change(box, { target: { value: 'Memories, not fibre.' } })
    first.unmount()

    render(<OpenQuestionNote lessonId="quantum_networking" index={1} />)
    expect(screen.getByLabelText(/your take/i).value).toBe('Memories, not fibre.')
    cleanup()
    render(<OpenQuestionNote lessonId="quantum_networking" index={2} />)
    expect(screen.getByLabelText(/your take/i).value).toBe('')
  })

  it('forgets an emptied note', () => {
    render(<OpenQuestionNote lessonId="qml" index={0} />)
    const box = screen.getByLabelText(/your take/i)
    fireEvent.change(box, { target: { value: 'x' } })
    fireEvent.change(box, { target: { value: '  ' } })
    expect(JSON.parse(localStorage.getItem('qcb.openQuestionNotes')).qml).toEqual({})
  })
})
