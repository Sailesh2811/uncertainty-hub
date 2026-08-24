/**
 * The saved-snippet client.
 *
 * The contract under test is the one stated in savedCode.js: unlike
 * progress.js, nothing here may swallow a failure. A save that quietly did
 * nothing would tell the user their code is stored when it is gone the moment
 * they close the tab, so every path has to reject — and reject with the API's
 * own message, since "Could not save your snippet. Please try again." is the
 * only actionable thing the backend gives us.
 */

import axios from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))
vi.mock('./auth.js', () => ({
  authHeaders: vi.fn(async () => ({ Authorization: 'Bearer test-token' })),
}))

const { deleteSnippet, listSnippets, saveSnippet, updateSnippet } =
  await import('./savedCode.js')

/** An axios rejection carrying a FastAPI `detail` body. */
function apiError(status, detail) {
  return Object.assign(new Error(`Request failed with status code ${status}`), {
    response: { status, data: { detail } },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('authentication', () => {
  it('sends the bearer token on every request', async () => {
    axios.get.mockResolvedValue({ data: { snippets: [] } })
    await listSnippets()

    expect(axios.get).toHaveBeenCalledWith('/api/code', {
      headers: { Authorization: 'Bearer test-token' },
    })
  })
})

describe('listSnippets', () => {
  it('returns the snippets the API sent', async () => {
    axios.get.mockResolvedValue({ data: { snippets: [{ id: 's1', title: 'Bell' }] } })
    await expect(listSnippets()).resolves.toEqual([{ id: 's1', title: 'Bell' }])
  })

  it('returns an empty list when the key is missing rather than undefined', async () => {
    // The caller maps over this; undefined would crash the dropdown.
    axios.get.mockResolvedValue({ data: {} })
    await expect(listSnippets()).resolves.toEqual([])
  })

  it('rejects with the API message on failure', async () => {
    axios.get.mockRejectedValue(apiError(502, 'Could not load your snippets. Please try again.'))
    await expect(listSnippets()).rejects.toThrow('Could not load your snippets. Please try again.')
  })
})

describe('saveSnippet', () => {
  it('posts the title and code and resolves to the new id', async () => {
    axios.post.mockResolvedValue({ data: { status: 'ok', id: 's9' } })

    await expect(saveSnippet('Bell pair', 'print(1)')).resolves.toBe('s9')
    expect(axios.post).toHaveBeenCalledWith(
      '/api/code/save',
      { title: 'Bell pair', code: 'print(1)' },
      { headers: { Authorization: 'Bearer test-token' } },
    )
  })

  it('rejects rather than resolving when the save fails', async () => {
    // The whole reason this module does not follow progress.js: resolving here
    // would light up a success state over a snippet that was never written.
    axios.post.mockRejectedValue(apiError(502, 'Could not save your snippet. Please try again.'))

    await expect(saveSnippet('t', 'code')).rejects.toThrow('Could not save your snippet')
  })

  it('falls back to a usable message when the error carries no detail', async () => {
    // A network failure has no response body at all.
    axios.post.mockRejectedValue(new Error('Network Error'))
    await expect(saveSnippet('t', 'code')).rejects.toThrow('Network Error')

    axios.post.mockRejectedValue({})
    await expect(saveSnippet('t', 'code')).rejects.toThrow('Could not save your snippet.')
  })
})

describe('updateSnippet', () => {
  it('sends only the fields that were provided', async () => {
    // A partial update must not blank the other column: the API treats an
    // absent key as "leave it alone", but an explicit undefined would serialise
    // away and a null would overwrite.
    axios.put.mockResolvedValue({ data: { status: 'ok' } })
    await updateSnippet('s1', { code: 'print(2)' })

    expect(axios.put).toHaveBeenCalledWith(
      '/api/code/s1',
      { code: 'print(2)' },
      expect.anything(),
    )
  })

  it('sends both fields when both are given', async () => {
    axios.put.mockResolvedValue({ data: { status: 'ok' } })
    await updateSnippet('s1', { title: 'New', code: 'x' })

    expect(axios.put.mock.calls[0][1]).toEqual({ title: 'New', code: 'x' })
  })

  it('preserves an intentional empty string', async () => {
    // Clearing the editor and saving is a real thing a user does; `code: ''`
    // must not be treated as "not provided".
    axios.put.mockResolvedValue({ data: { status: 'ok' } })
    await updateSnippet('s1', { code: '' })

    expect(axios.put.mock.calls[0][1]).toEqual({ code: '' })
  })

  it('surfaces a 404 as a rejection', async () => {
    axios.put.mockRejectedValue(apiError(404, 'Snippet not found'))
    await expect(updateSnippet('gone', { code: 'x' })).rejects.toThrow('Snippet not found')
  })
})

describe('deleteSnippet', () => {
  it('deletes by id', async () => {
    axios.delete.mockResolvedValue({ data: { status: 'ok' } })
    await deleteSnippet('s1')

    expect(axios.delete).toHaveBeenCalledWith('/api/code/s1', expect.anything())
  })

  it('rejects on failure so the row is not removed from the list optimistically', async () => {
    axios.delete.mockRejectedValue(apiError(404, 'Snippet not found'))
    await expect(deleteSnippet('s1')).rejects.toThrow('Snippet not found')
  })
})
