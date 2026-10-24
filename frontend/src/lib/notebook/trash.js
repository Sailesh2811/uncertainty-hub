// Recently deleted notes, and getting one back.
//
// The safety net for a deleted note already existed in full; nothing in the UI
// could reach it. `deleteNote` takes a `pre-delete` snapshot that "deliberately
// outlives the note" (see notebookStore), `remoteDelete` tombstones the row
// rather than removing it, and `purgeExpiredTombstones` leaves both alone for
// TOMBSTONE_RETENTION_DAYS. So for thirty days every deleted note is sitting
// there intact, and the only door to it was an eight-second undo toast. Miss
// the toast and the note read as gone. This module is the door.
//
// A restored note is whole, because the two halves of it survive in different
// places and this is the only code that knows that:
//
//   - the tombstoned row in `notebook_notes` keeps title, folder, tags, pinned,
//     template and attachment. `remoteDelete` blanks `content` and nothing else.
//   - the newest `pre-delete` / `pre-import` row in `notebook_note_versions`
//     keeps the body. It is the most recent insert for that note, so the
//     twenty-version trim can never be what removes it.
//
// Listing reads only the first half: a trash list wants titles and dates, and
// pulling every deleted body to draw them would move megabytes to render a
// list of names. The body is fetched for the one note being restored.
//
// Signed out there is no trash at all, by the same line sync and history draw:
// nothing was ever sent, so nothing is held. The delete toast remains the only
// undo, and `listTrash` says so rather than reporting an empty list.

import { getSupabase, getUser } from '../auth.js'
import { getNote, restoreNote, textBlock } from './notebookStore.js'
import { TOMBSTONE_RETENTION_DAYS } from './retention.js'
import { deleteNoteAssets } from './assets.js'
import { deleteVersionsFor } from './versions.js'

const NOTES_TABLE = 'notebook_notes'
const VERSIONS_TABLE = 'notebook_note_versions'

// The reasons that mean "this note was retired", as opposed to a routine
// checkpoint. Kept in step with VERSION_REASONS in versions.js.
const RETIRING_REASONS = ['pre-delete', 'pre-import']

const DAY_MS = 24 * 60 * 60 * 1000

/** Whole days left before the purge takes this note for good. Never below 0. */
export function daysLeft(deletedAt, now = Date.now()) {
  const gone = TOMBSTONE_RETENTION_DAYS * DAY_MS - (now - deletedAt)
  return Math.max(0, Math.ceil(gone / DAY_MS))
}

function rowToTrashed(row) {
  const deletedAt = Date.parse(row.deleted_at) || 0
  return {
    id: row.id,
    title: row.title || 'Untitled note',
    folder: row.folder,
    tags: row.tags || [],
    pinned: Boolean(row.pinned),
    templateType: row.template_type || undefined,
    attachedTo: row.attached_to || null,
    createdAt: Date.parse(row.created_at) || 0,
    deletedAt,
    daysLeft: daysLeft(deletedAt),
  }
}

/**
 * Deleted notes still inside the retention window, newest first.
 *
 * Returns `{ notes, error, signedIn }`. The error is explicit for the same
 * reason `listVersions` carries one: an empty trash and an unreachable trash
 * look identical to a caller handed a bare array, and telling someone their
 * deleted note is not there when the request merely failed is the worse lie.
 */
export async function listTrash() {
  const userId = getUser()?.id
  if (!userId) return { notes: [], error: null, signedIn: false }

  try {
    const { data, error } = await (await getSupabase())
      .from(NOTES_TABLE)
      .select('id,title,folder,tags,pinned,template_type,attached_to,created_at,deleted_at')
      .eq('user_id', userId)
      .not('deleted_at', 'is', null)
      .order('deleted_at', { ascending: false })
    if (error) throw error

    const notes = (data || [])
      .map(rowToTrashed)
      // A note whose delete was undone on this or another device is live again,
      // and its tombstone row is already cleared by the revive -- but a pull
      // that has not happened yet would leave it in both lists at once, which
      // reads as a note that is somehow deleted and open at the same time.
      .filter((n) => !getNote(n.id))
      // The purge runs once per browser per day, so an expired note can still
      // have a row when nothing has opened the notebook for a while. It is not
      // restorable (the purge is coming for it), so it is not offered.
      .filter((n) => n.daysLeft > 0)

    return { notes, error: null, signedIn: true }
  } catch (err) {
    console.warn('[notebook] could not load the trash:', err?.message)
    return { notes: [], error: err?.message || 'Could not load deleted notes', signedIn: true }
  }
}

/** The body kept for a deleted note, or null when none was stored. */
async function fetchDeletedBody(noteId) {
  const userId = getUser()?.id
  if (!userId || !noteId) return null
  const { data, error } = await (await getSupabase())
    .from(VERSIONS_TABLE)
    .select('content')
    .eq('user_id', userId)
    .eq('note_id', noteId)
    .in('reason', RETIRING_REASONS)
    .order('created_at', { ascending: false })
    .limit(1)
  if (error) throw error
  const content = data?.[0]?.content
  return Array.isArray(content) && content.length ? content : null
}

/**
 * Put a deleted note back, under its original id so links to it resolve again.
 *
 * Returns `{ note, error, emptied }`. `emptied` means the metadata came back
 * but the body did not: the note is restored as an empty page rather than
 * refused, because its title, folder and tags are still worth more than
 * nothing, and the caller says so instead of letting a blank note look like
 * the snapshot was fine.
 *
 * `restoreNote` owns the rest: it refuses past the note allowance (announcing
 * the unlock card itself and returning null), bumps `updatedAt` past the
 * tombstone so the next sync cannot re-delete what was just revived, and
 * pushes a row with `deleted_at: null`.
 */
export async function restoreFromTrash(entry) {
  if (!entry?.id) return { note: null, error: 'That note could not be identified.', emptied: false }

  let content = null
  let emptied = false
  try {
    content = await fetchDeletedBody(entry.id)
    emptied = content === null
  } catch (err) {
    console.warn('[notebook] could not read the deleted body:', err?.message)
    return { note: null, error: err?.message || 'Could not read that note back', emptied: false }
  }

  const note = restoreNote({
    id: entry.id,
    title: entry.title,
    content: content || [textBlock('')],
    tags: entry.tags || [],
    folder: entry.folder,
    pinned: entry.pinned,
    templateType: entry.templateType,
    attachedTo: entry.attachedTo,
    createdAt: entry.createdAt || Date.now(),
  })

  // null is the allowance refusing, which announces its own unlock card, or a
  // full localStorage. Either way there is no note and no error sentence to add.
  return { note, error: null, emptied: Boolean(note) && emptied }
}

/**
 * Delete one note for good, ahead of the retention window.
 *
 * Same order as the retention purge, for the same reason: images and versions
 * first, because once the row is gone nothing remembers the id and the files
 * are orphaned with no way to find them again. This order can only ever leave
 * a retryable tombstone behind.
 */
export async function purgeFromTrash(id) {
  const userId = getUser()?.id
  if (!userId || !id) return false
  try {
    await deleteNoteAssets(id)
    await deleteVersionsFor(id)
    const { error } = await (await getSupabase())
      .from(NOTES_TABLE)
      .delete()
      .eq('user_id', userId)
      .eq('id', id)
      .not('deleted_at', 'is', null) // never let this reach a live note
    if (error) throw error
    return true
  } catch (err) {
    console.warn('[notebook] could not purge the note:', err?.message)
    return false
  }
}

/** Empty the whole trash. Returns how many notes actually went. */
export async function emptyTrash(ids = []) {
  let purged = 0
  for (const id of ids) {
    if (await purgeFromTrash(id)) purged += 1
  }
  return purged
}
