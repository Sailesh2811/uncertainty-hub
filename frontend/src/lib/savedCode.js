/**
 * Saved compiler snippets — thin client over /api/code/*.
 *
 * Distinct from the compiler *draft* in notebook/notebookStore.js: the draft is
 * a single localStorage mirror of whatever is in the editor right now, so the
 * Notebook can import it. These are named snippets the user chose to keep, and
 * they live in Supabase so they follow the account across devices.
 *
 * Unlike lib/progress.js, nothing here swallows a failure. Progress sync can
 * fall back to localStorage and still be broadly truthful; a save that silently
 * did nothing would tell the user their code is stored when it is gone the
 * moment they close the tab. Callers get the rejection and show it.
 */

import axios from 'axios'
import { authHeaders } from './auth.js'

/** Pull the API's message out of an axios error, falling back to something usable. */
function apiMessage(err, fallback) {
  return err?.response?.data?.detail || err?.message || fallback
}

/** All snippets for the signed-in user, newest first. */
export async function listSnippets() {
  try {
    const res = await axios.get('/api/code', { headers: await authHeaders() })
    return res.data.snippets || []
  } catch (err) {
    throw new Error(apiMessage(err, 'Could not load your snippets.'))
  }
}

/** Create a snippet. Resolves to its new id. */
export async function saveSnippet(title, code) {
  try {
    const res = await axios.post('/api/code/save', { title, code },
      { headers: await authHeaders() })
    return res.data.id
  } catch (err) {
    throw new Error(apiMessage(err, 'Could not save your snippet.'))
  }
}

/** Overwrite an existing snippet's title and/or code. */
export async function updateSnippet(id, { title, code }) {
  try {
    const body = {}
    if (title !== undefined) body.title = title
    if (code !== undefined) body.code = code
    await axios.put(`/api/code/${id}`, body, { headers: await authHeaders() })
  } catch (err) {
    throw new Error(apiMessage(err, 'Could not update your snippet.'))
  }
}

/** Delete a snippet. The API answers 404 for someone else's id as well as a
 *  missing one, so both surface here as the same "not found". */
export async function deleteSnippet(id) {
  try {
    await axios.delete(`/api/code/${id}`, { headers: await authHeaders() })
  } catch (err) {
    throw new Error(apiMessage(err, 'Could not delete your snippet.'))
  }
}
