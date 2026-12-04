/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const session = { user: { id: 'u-1' } }
vi.mock('../../lib/useSessionUser.js', () => ({ useSessionUser: () => session.user }))

const api = vi.hoisted(() => ({
  listSubmissions: vi.fn(),
  uploadSubmission: vi.fn(),
  withdrawSubmission: vi.fn(),
  submissionLink: vi.fn(),
}))
vi.mock('../../lib/assessment/projectUploads.js', async (importOriginal) => ({
  ...(await importOriginal()), ...api,
}))

const { default: ProjectSubmissions } = await import('./ProjectSubmissions.jsx')

const ROW = {
  id: 's-1', title: 'Grover search', note: null, file_path: 'u-1/a/g.pdf',
  file_name: 'g.pdf', file_size: 2048, mime_type: 'application/pdf', created_at: '2026-12-03T10:00:00Z',
}

const mount = () => render(<MemoryRouter><ProjectSubmissions /></MemoryRouter>)

describe('ProjectSubmissions', () => {
  beforeEach(() => {
    session.user = { id: 'u-1' }
    Object.values(api).forEach(fn => fn.mockReset())
    api.listSubmissions.mockResolvedValue([])
  })
  afterEach(cleanup)

  it('asks a signed-out reader to sign in and loads nothing', () => {
    session.user = null
    mount()
    expect(screen.getByText(/sign in to hand in a project/i)).toBeTruthy()
    expect(screen.getByRole('link', { name: /sign in/i }).getAttribute('href'))
      .toBe('/login?next=%2Fassessment%3Fmode%3Dprojects')
    expect(api.listSubmissions).not.toHaveBeenCalled()
  })

  it('says when nothing is handed in yet', async () => {
    mount()
    expect(await screen.findByText(/nothing handed in yet/i)).toBeTruthy()
  })

  it('shows a failed list as an error with a retry, not as an empty list', async () => {
    api.listSubmissions.mockRejectedValueOnce(new Error('Your submissions could not be loaded.'))
    mount()
    expect(await screen.findByText(/could not be loaded/i)).toBeTruthy()
    expect(screen.queryByText(/nothing handed in yet/i)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /try again/i }))
    expect(await screen.findByText(/nothing handed in yet/i)).toBeTruthy()
  })

  it('refuses to upload without a title or a file, before calling the server', async () => {
    mount()
    await screen.findByText(/nothing handed in yet/i)
    fireEvent.click(screen.getByRole('button', { name: /upload project/i }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/title/i)
    expect(api.uploadSubmission).not.toHaveBeenCalled()
  })

  it('uploads, then lists the new submission and clears the form', async () => {
    api.uploadSubmission.mockResolvedValue(ROW)
    mount()
    await screen.findByText(/nothing handed in yet/i)
    fireEvent.change(screen.getByLabelText(/title/i), { target: { value: 'Grover search' } })
    const file = new File(['%PDF'], 'g.pdf', { type: 'application/pdf' })
    fireEvent.change(screen.getByLabelText(/^file$/i), { target: { files: [file] } })
    fireEvent.click(screen.getByRole('button', { name: /upload project/i }))
    expect(await screen.findByText(/is handed in/i)).toBeTruthy()
    expect(api.uploadSubmission).toHaveBeenCalledWith({ file, title: 'Grover search', note: '' })
    expect(screen.getByText('Grover search', { selector: 'strong' })).toBeTruthy()
    expect(screen.getByLabelText(/title/i).value).toBe('')
  })

  it('withdraws only after a second, explicit confirmation', async () => {
    api.listSubmissions.mockResolvedValue([ROW])
    api.withdrawSubmission.mockResolvedValue()
    mount()
    await screen.findByText('Grover search', { selector: 'strong' })
    fireEvent.click(screen.getByRole('button', { name: /^withdraw grover search/i }))
    expect(api.withdrawSubmission).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: /^keep grover search/i }))
    expect(screen.getByText('Grover search', { selector: 'strong' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /^withdraw grover search/i }))
    fireEvent.click(screen.getByRole('button', { name: /withdraw grover search for good/i }))
    expect(await screen.findByText(/nothing handed in yet/i)).toBeTruthy()
    expect(api.withdrawSubmission).toHaveBeenCalledWith(ROW)
  })

  it('keeps keyboard focus in place as each confirm step replaces the focused button', async () => {
    api.listSubmissions.mockResolvedValue([ROW])
    api.withdrawSubmission.mockResolvedValue()
    mount()
    await screen.findByText('Grover search', { selector: 'strong' })
    fireEvent.click(screen.getByRole('button', { name: /^withdraw grover search$/i }))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /^keep grover search/i }))
    fireEvent.click(screen.getByRole('button', { name: /^keep grover search/i }))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /^withdraw grover search$/i }))

    fireEvent.click(screen.getByRole('button', { name: /^withdraw grover search$/i }))
    fireEvent.click(screen.getByRole('button', { name: /withdraw grover search for good/i }))
    expect((await screen.findByRole('status')).textContent).toBe('"Grover search" is withdrawn.')
    // The withdraw resolves outside act(), so the focus effect lands a tick
    // after the status message renders.
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { name: /handed in/i })))
  })

  it('drops the upload message once that submission is withdrawn', async () => {
    api.uploadSubmission.mockResolvedValue(ROW)
    api.withdrawSubmission.mockResolvedValue()
    mount()
    await screen.findByText(/nothing handed in yet/i)
    fireEvent.change(screen.getByLabelText(/title/i), { target: { value: 'Grover search' } })
    fireEvent.change(screen.getByLabelText(/^file$/i), {
      target: { files: [new File(['%PDF'], 'g.pdf', { type: 'application/pdf' })] },
    })
    fireEvent.click(screen.getByRole('button', { name: /upload project/i }))
    await screen.findByText(/is handed in/i)

    fireEvent.click(screen.getByRole('button', { name: /^withdraw grover search$/i }))
    fireEvent.click(screen.getByRole('button', { name: /withdraw grover search for good/i }))
    await screen.findByText(/is withdrawn/i)
    expect(screen.queryByText(/is handed in/i)).toBeNull()
  })
})
