/**
 * @vitest-environment jsdom
 *
 * The loading mark is decoration and the words carry the meaning: the mark
 * is hidden from assistive tech, a waiting region is one status with its
 * sentence, and the shared status message draws the mark, not a spinner.
 */
import React from 'react'
import { describe, it, expect, afterEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import QubitLoader, { LoadingState } from './QubitLoader.jsx'
import StatusMessage from './StatusMessage.jsx'

afterEach(cleanup)

describe('QubitLoader', () => {
  it('draws the arrow, both shadows and the rim, hidden from screen readers', () => {
    const { container } = render(<QubitLoader size="md" />)
    const mark = container.querySelector('.qloader')
    expect(mark.getAttribute('aria-hidden')).toBe('true')
    expect(mark.classList.contains('qloader-md')).toBe(true)
    for (const part of ['.qloader-rim', '.qloader-zero', '.qloader-one', '.qloader-arm .qloader-arrow', '.qloader-head']) {
      expect(container.querySelector(part)).not.toBeNull()
    }
  })

  it('announces a waiting region once, by its sentence', () => {
    const { getByRole } = render(<LoadingState label="Loading the chapter" />)
    const status = getByRole('status')
    expect(status.getAttribute('aria-busy')).toBe('true')
    expect(status.textContent).toBe('Loading the chapter')
    expect(status.querySelector('.qloader-lg')).not.toBeNull()
  })

  it('uses the small mark when the region is a line of text', () => {
    const { container } = render(<LoadingState inline label="Loading your notes." />)
    expect(container.querySelector('.loading-state.is-inline .qloader-sm')).not.toBeNull()
  })

  it('is what the shared status message shows while loading, and only then', () => {
    const a = render(<StatusMessage kind="loading">Loading your record.</StatusMessage>)
    expect(a.container.querySelector('.status-message .qloader')).not.toBeNull()
    expect(a.container.querySelector('.spin, .animate-spin')).toBeNull()
    cleanup()
    const b = render(<StatusMessage kind="empty">Nothing yet.</StatusMessage>)
    expect(b.container.querySelector('.qloader')).toBeNull()
  })
})
