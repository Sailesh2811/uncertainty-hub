// Project uploads: coursework handed in from the assessment page (0023).
//
// Bytes go to the private `project-submissions` bucket under the uploader's own
// uid prefix, and a row in `project_submissions` says what was handed in. Both
// writes go straight to Supabase as the signed-in user, so the policies in 0023
// are the boundary, the same way the notebook's assets work (lib/notebook/assets.js).
//
// The checks in this file are for the learner's convenience, not for safety.
// 0023 enforces each of them again in the database, where a learner talking to
// the API directly cannot skip them: the bucket's size and type limits, the
// uid prefix, a 60-file cap, a row that must point at a real stored file, and
// a handed-in time, size and type the server records rather than accepts.
//
// ERROR POLICY: nothing is swallowed, the savedCode.js rule. An upload that
// quietly did nothing would tell a learner their project is handed in when it
// is not. The one cleanup step (removing the file when the row insert fails)
// is best-effort, because the learner's error is the row, not the leftover.

import { getSupabase, getUser } from '../auth.js'

export const SUBMISSION_BUCKET = 'project-submissions'
export const MAX_SUBMISSION_BYTES = 25 * 1024 * 1024

// Mirrors 0023's allowed_mime_types, keyed by extension because browsers give
// `.ipynb` and `.py` no type, or a different one each.
const TYPES_BY_EXT = {
  pdf: 'application/pdf',
  zip: 'application/zip',
  ipynb: 'application/x-ipynb+json',
  json: 'application/json',
  txt: 'text/plain',
  py: 'text/x-python',
  md: 'text/markdown',
  csv: 'text/csv',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
}

export const ACCEPT_ATTR = Object.keys(TYPES_BY_EXT).map(ext => `.${ext}`).join(',')
export const ACCEPT_LABEL = 'PDF, ZIP, notebook (.ipynb), Python, Markdown, text, CSV, JSON, PNG or JPEG'

function extensionOf(name) {
  const dot = name.lastIndexOf('.')
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : ''
}

/** The type the bucket will accept for this file, or null if it will refuse it. */
export function submissionType(file) {
  return TYPES_BY_EXT[extensionOf(file?.name || '')] || null
}

/**
 * A storage key from a file name: letters, digits, dot, dash and underscore
 * only, because Storage keys reject some characters and a space in a URL is a
 * support ticket. The original name is kept on the row for display.
 */
export function safeFileName(name) {
  const cleaned = String(name || '')
    .normalize('NFKD')
    .replace(/[^\w.-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[._]+/, '')
    .slice(-120)
  return cleaned || 'file'
}

/** Why this file cannot be handed in, as a sentence, or null when it can. */
export function checkSubmission({ file, title }) {
  if (!title || !title.trim()) return 'Give the submission a title.'
  if (title.trim().length > 160) return 'Keep the title under 160 characters.'
  if (!file) return 'Choose a file to upload.'
  if (file.size === 0) return 'That file is empty.'
  if (file.size > MAX_SUBMISSION_BYTES) return 'That file is larger than the 25 MB limit.'
  if (!submissionType(file)) return `That kind of file cannot be uploaded. Use ${ACCEPT_LABEL}.`
  return null
}

const COLUMNS = 'id, title, note, file_path, file_name, file_size, mime_type, created_at'

/** The signed-in learner's submissions, newest first. */
export async function listSubmissions() {
  const { data, error } = await (await getSupabase())
    .from('project_submissions')
    .select(COLUMNS)
    .order('created_at', { ascending: false })
  if (error) throw new Error('Your submissions could not be loaded.')
  return data || []
}

/** Upload one file and record it. Returns the new row. */
export async function uploadSubmission({ file, title, note }) {
  const problem = checkSubmission({ file, title })
  if (problem) throw new Error(problem)
  const userId = getUser()?.id
  if (!userId) throw new Error('Sign in to upload a project.')

  const supabase = await getSupabase()
  const contentType = submissionType(file)
  const path = `${userId}/${crypto.randomUUID()}/${safeFileName(file.name)}`

  const { error: uploadError } = await supabase.storage
    .from(SUBMISSION_BUCKET)
    .upload(path, file, { contentType, upsert: false })
  if (uploadError) {
    // Storage refuses with a policy error once 60 files are held (0023); the
    // one cause the learner can act on, so it is named alongside the retry.
    console.warn('[project uploads] upload refused:', uploadError.message)
    throw new Error('The file could not be uploaded. Try again. If you have many uploads, withdraw old ones first.')
  }

  const { data, error } = await supabase
    .from('project_submissions')
    .insert({
      user_id: userId,
      title: title.trim(),
      note: note?.trim() || null,
      file_path: path,
      file_name: String(file.name).slice(0, 200),
      file_size: file.size,
      mime_type: contentType,
    })
    .select(COLUMNS)
    .single()
  if (error) {
    // Best-effort: a file left behind still counts toward the 60-file cap.
    await supabase.storage.from(SUBMISSION_BUCKET).remove([path]).catch(() => {})
    console.warn('[project uploads] record refused:', error.code, error.message)
    // 54000 is the row quota trigger (0001): the one refusal the learner can fix.
    if (error.code === '54000') throw new Error('You have reached the limit of 50 submissions. Withdraw an old one first.')
    throw new Error('The file uploaded but could not be recorded. Try again.')
  }
  return data
}

/** A short-lived link to download one of the learner's own files. */
export async function submissionLink(row) {
  const { data, error } = await (await getSupabase()).storage
    .from(SUBMISSION_BUCKET)
    .createSignedUrl(row.file_path, 60, { download: row.file_name })
  if (error || !data?.signedUrl) throw new Error('A download link could not be made. Try again.')
  return data.signedUrl
}

/** Withdraw a submission: the row first, then its file. */
export async function withdrawSubmission(row) {
  const supabase = await getSupabase()
  const { error } = await supabase.from('project_submissions').delete().eq('id', row.id)
  if (error) throw new Error('That submission could not be withdrawn. Try again.')
  // The row is gone, so the learner's view is right; a file left behind is
  // only storage, and is still inside their own prefix.
  await supabase.storage.from(SUBMISSION_BUCKET).remove([row.file_path]).catch(() => {})
}

/** "2.4 MB", "830 KB". */
export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
