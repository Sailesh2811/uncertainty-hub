# Research Notebook — Limitations & Improvement Plan

Status: phases 0–5 shipped 2026-08-26; phase 6 outstanding
Scope: `frontend/src/lib/notebook/`, `frontend/src/components/notebook/`,
`frontend/src/pages/Notebook.jsx`, `frontend/src/pages/NotebookNote.jsx`,
`supabase/migrations/001_notebook_notes.sql`.

The notebook shipped as a local-first MVP and the MVP choices are visible. This
document records what those choices cost, what is already built (more than the
backlog assumed), and the order to fix things in.

---

## 0. Corrections to the original limitation list

Two items were assessed before reading the code and are wrong in a way that
changes priority.

**"Code execution lacks auth feedback" is understated — it is a live bug.**
`/api/execute` authenticates unconditionally:

```py
# backend/app/routes/execute.py:105
user = get_authenticated_user(request)
```

The Compiler passes a token; the notebook does not:

```js
// frontend/src/pages/Compiler.jsx:638  — correct
const res = await axios.post('/api/execute', { code }, { headers: await authHeaders() })

// frontend/src/components/notebook/CodeBlock.jsx:48  — no headers
const res = await axios.post('/api/execute', { code: block.code })
```

So a Run inside a note returns 401 for **every** user, signed in or not, and
`CodeBlock`'s error mapping renders it as `Server error (401)`. The same omission
exists at `frontend/src/components/projects/GuidedCodeTrack.jsx:78`, so project
labs are broken the same way. This is P0 and it is a two-line fix plus a
signed-out branch.

**"Lab Report Mode" is mostly built.** Already present:

| Piece | Where |
| --- | --- |
| `lab-report` seed template | `lib/notebook/templates.js:163` |
| Note → Markdown serializer | `pages/NotebookNote.jsx:43` (`noteToMarkdown`) |
| Copy-as-Markdown / download `.md` | `NotebookNote.jsx:474,488` |
| Print-ready DOM + `window.print()` → PDF | `NotebookNote.jsx:105-160,394` |

What is actually missing is the **share link** and a report *view* that enforces
the objective/method/result/interpretation structure rather than merely seeding
it. Scope item 1 down accordingly.

---

## 1. Limitations, grounded in the code

### 1.1 Sync is last-writer-wins, and deletes do not propagate

`notebookStore.js` is explicit about this in its header comment, and
`syncWithRemote()` implements exactly it:

```js
// notebookStore.js — pull side
if (!local || (remoteNote.updatedAt || 0) > (local.updatedAt || 0)) {
  merged[id] = remoteNote
}
```

Consequences:

- **Silent overwrite.** Edit a note offline on device A, edit it on device B,
  reconnect — the older edit vanishes with no record that it existed.
- **Deletes resurrect.** `deleteNote()` removes the row remotely, but device B
  still holds a local copy with a live `updatedAt`. Its next `syncWithRemote()`
  finds no remote row and classifies the note as "local note the remote does not
  have yet" → it re-uploads it. The delete is not just un-propagated, it is
  *undone*.
- **Full-note upsert.** Every push writes the whole `content` jsonb. Fine at
  MVP sizes, wasteful once notes carry images.

The table has no tombstone column:

```sql
-- supabase/migrations/001_notebook_notes.sql
create table if not exists public.notebook_notes (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  ... -- no deleted_at
);
```

### 1.2 localStorage is the source of truth, with a hard ceiling

`STORE_KEY = 'qcb.notebook.notes'` holds *every* note as one JSON string.
`getStorageInfo()` measures it against a hardcoded 5 MB budget. Images are
base64 data URIs inside that same string, capped per-image at 1.5 MB
(`NoteDocument.jsx:36`).

So three or four screenshots can consume the entire notebook's budget for all
notes combined. `writeStore()` returns `false` on quota failure and
`updateNote()` correctly propagates that as a save error — the failure is
handled honestly, but the ceiling itself is low and shared.

Base64 also inflates: a 1.1 MB PNG becomes ~1.5 MB of UTF-16 in localStorage and
~1.5 MB of jsonb per sync push.

### 1.3 Circuit blocks are read-only snapshots

`CircuitBlock.jsx` renders `format: 'qcircuit.json@1'` data through
`NotebookCircuitView`. Any change means leaving for the Composer and
re-importing. The snapshot semantics are defensible — a lab record *should*
freeze what was run — but there is no lightweight "tweak and re-run" path, and
no indication of whether a snapshot has drifted from the circuit it came from.

### 1.4 No version history

`updateNote()` shallow-merges and overwrites. `restoreNote()` exists but only
serves the delete-toast undo. A bad paste, a botched find-replace, or a sync
overwrite is unrecoverable. `exportAllNotes()` is the only safety net and it is
manual.

### 1.5 No learning intelligence

There is no AI surface anywhere in the notebook — and, importantly, **no AI
backend in the project at all**. `backend/app/routes/` contains `activity`,
`execute`, `lessons`, `progress`, `saved_code`, `simulate`. No provider SDK is
in `requirements.txt`. Every "Explain this" idea therefore requires new backend
surface, a key, rate limiting and cost control — it is the largest item on the
list by a wide margin, not a UI addition.

### 1.6 Organization plateaus

Folders, tags, pins, wiki-links/backlinks (`noteUtils.js`) and full-text search
(`searchNotes`, with a `WeakMap` haystack cache) are all in place and work well.
What is missing is *connection to the rest of the app*: a note cannot be
attached to a lesson or a project, and nothing in `Lesson.jsx` links to the
notebook (`grep notebook frontend/src/pages/Lesson.jsx` → no hits). The notebook
is a good product sitting beside Quantum Codebook rather than inside it.

---

## 2. Plan

Ordered by (user-visible value) ÷ (effort), with correctness first.

### Phase 0 — Fix what is broken ✅ DONE (2026-08-26)

Confirmed the diagnosis, then fixed the class rather than the two instances.

**`lib/executeCode.js` is now the only way to reach `/api/execute`.** The header
is not a parameter — anything that runs code goes through `executeCode()` and
the token comes with it, so there is no second call site left to forget. The
Compiler was migrated onto it too (its own error mapping is what the helper's
was modelled on), which is what removes the drift that caused this.

Signed-out handling, per surface:

- **CodeBlock** replaces Run with "Sign in to run" rather than disabling it, and
  `run()` *also* guards internally — Monaco's Ctrl+Enter binding is a second,
  invisible entry point that swapping the toolbar button does not disable.
  Nothing is written to `lastResult`, because that is persisted with the note: a
  "you're signed out" message stored there renders in the red output panel as a
  fake execution failure, and survives signing in and reloading.
- **GuidedCodeTrack** reports it as a step message and skips `step.validate`
  entirely — validating against empty stdout would fail the learner's step for a
  reason unrelated to their code.

17 new tests (`executeCode.test.js` ×12, `CodeBlock.test.jsx` ×5). Suite green
at 490.

Two things surfaced along the way, both fixed:

- **`vite.config.js` needed `esbuild: { jsx: 'automatic' }`.** Vitest runs its
  own nested Vite that `plugin-react` never reaches, so JSX in any component
  under test fell through to esbuild's *classic* runtime and threw "React is not
  defined". No `.jsx` component had ever been tested here, so nothing had
  exposed it. A no-op for the production build.
- **A latent `react-hooks/set-state-in-effect` error in `GuidedCodeTrack`.**
  Removing the `try/catch` made the component analyzable to the React Compiler
  lint, which then flagged a pre-existing effect that reset run state on step
  change — it forced a second render pass, so each new step painted once
  carrying the *previous* step's output before clearing. Converted to React's
  documented render-time reset. `npx eslint src` is now clean tree-wide.

Not fixed, and not ours: `backend/tests/test_simulate_limits.py::test_a_burst_is_eventually_refused`
fails identically at clean HEAD (verified by stashing). Backend otherwise
98 passed, 4 skipped.

<details>
<summary>Original plan for this phase</summary>

**0.1 Send the token from the notebook.**

```js
// CodeBlock.jsx
import { authHeaders } from '../../lib/auth.js'
const res = await axios.post('/api/execute', { code: block.code }, { headers: await authHeaders() })
```

Apply the identical fix to `GuidedCodeTrack.jsx:78`.

**0.2 Give signed-out users a real state, not an error.** Read the user from
`lib/auth.js`; when absent, render the Run button disabled with a "Sign in to
run code" affordance and a link to sign-in, matching how the Compiler gates
itself. Never let that path reach `lastResult.error`.

**0.3 Map 401 explicitly** in the catch, so an expired token in a long-lived tab
reads "Your session expired — sign in again" rather than `Server error (401)`.

**0.4 Test.** `CodeBlock` needs a jsdom suite asserting: header present when
signed in, no request fired when signed out, 401 → session-expired copy.

*Exit criterion: running a Qiskit cell in a note produces counts.*

</details>

---

### Phase 1 — Trustworthy sync ✅ DONE (2026-08-26)

Shipped in `notebookStore.js`, `007_notebook_tombstones.sql`, `SyncStatus.jsx`,
`useSyncStatus.js`, and the two notebook pages. 20 new tests in
`notebookStore.test.js`; suite green at 413.

**Run `007` in the Supabase SQL editor before deploying the frontend.** The new
client writes `deleted_at` on every upsert, so against a table without the
column *all* note syncing fails, not just deletes (notes stay safe locally).

Two things changed from the plan as written, both because the tests found them:

- **`syncWithRemote` now drains the debounce queue** on entry instead of racing
  it. A queued push could land *after* the pull had already decided what to do
  with that note, re-pushing a body the merge had just superseded. It also left
  the indicator reading "Pending" right after a sync that had sent everything.
  The queue is restored if the fetch throws.
- **`error` outranks `pending`** in the status priority. After a failed call the
  queue is non-empty *because* of the failure, so "Pending" described the
  symptom and hid the cause — and read identically to a sync that was just slow.

Also handled, and not in the original plan:

- `restoreNote` bumps `updatedAt` past the tombstone it is undoing. Restoring
  with the original timestamp left the note older than its own deletion, so the
  next sync re-deleted it on the device that had just undone the delete.
- `importNotes({ mode: 'replace' })` tombstones the notes it drops. Without
  that, the next sync adopted them straight back and "replace" quietly behaved
  like "merge".
- `exportAllNotes` strips `syncedAt`, and `importNotes` clears it. A watermark
  carried into another browser claims a confirmation that browser never got, so
  the note would look clean and never upload.
- `fetchNoteRemote` filters `deleted_at is null`, so following a stale link
  can't pull a deleted note back into the store.

<details>
<summary>Original plan for this phase</summary>

**1.1 Tombstones.** New `supabase/migrations/007_notebook_tombstones.sql`
(additive; follows the two-phase convention in `CLAUDE.md`):

```sql
alter table public.notebook_notes
  add column if not exists deleted_at timestamptz;
create index if not exists notebook_notes_user_updated_idx
  on public.notebook_notes(user_id, updated_at);
```

`deleteNote()` becomes a soft delete: write `deleted_at`, keep the row, drop it
from the local store. `syncWithRemote()` skips rows with `deleted_at` on the
pull *and* deletes any local copy of them — which is what actually stops the
resurrection in 1.1. A monthly hard-purge of rows older than 30 days can come
later.

**1.2 Conflict detection instead of silent loss.** Track `syncedAt` per note
locally (the `updated_at` last confirmed by the server). On pull, a note where
`local.updatedAt > local.syncedAt` **and** `remote.updatedAt > local.syncedAt`
is a genuine divergence: keep local, stash the remote body as a conflict copy
(`"<title> (conflicted copy from another device)"`), and surface it. Never
discard a user's text to resolve a conflict.

**1.3 Honest sync status.** `NotebookNote.jsx:177` already tracks
`idle | saving | saved | error` for the *local* write. Extend to a two-part
indicator, because "Saved" currently means only "saved in this browser":

| State | Meaning |
| --- | --- |
| Saved locally | localStorage write succeeded |
| Synced | server confirmed the upsert |
| Pending · N | queued in `_pendingPush`, or offline |
| Offline | `navigator.onLine === false` |
| Conflict | divergence detected (1.2), with a resolve action |
| Sync failed | remote rejected; retryable |

`scheduleRemoteUpsert`/`flushRemoteUpserts` already hold the queue; expose a
subscribable status rather than only `console.warn`-ing failures.

**1.4 Storage pressure surfaced early.** `getStorageInfo()` exists but is
under-used. Warn at 75% and block new image embeds at 90%, pointing at the
export action — a hard "quota exceeded" at save time is a bad first warning.

</details>

---

### Phase 2 — Assets out of localStorage ✅ DONE (2026-08-26)

Shipped in `008_notebook_assets.sql`, `lib/notebook/assets.js`,
`lib/notebook/assetMigration.js`, `NoteDocument.jsx` and `Notebook.jsx`.
30 new tests; suite green at 524.

**Run `008` in the Supabase SQL editor.** Unlike `007`, ordering doesn't matter:
an older client never touches the bucket, and a newer one falls back to base64
if the upload fails, so neither order can lose an image.

**The bucket is public, by decision.** Images persist as ordinary markdown
`![alt](url)` inside the note body, so the URL is what gets synced, exported to
`.md`, and rendered into print/PDF. A signed URL expires, which would rot every
one of those and put a rewrite pass in the save, export and print paths — and
would make Phase 5's share link substantially harder, since the viewer has no
session. Access control is by unguessability instead: `{user_id}/{note_id}/{uuid}.{ext}`,
with listing denied. **This is not suitable for genuinely sensitive material**,
and that limit should be stated wherever sharing is later offered.

Design points worth keeping:

- **Nothing about a note's persisted shape changed.** Still `![alt](url)` in a
  text block. Export, print, search, sync and backlinks all keep working
  untouched, and a note written before this still renders.
- **Signed out still embeds base64,** at the old 1.5 MB cap, because the
  notebook must stay usable without an account. Signed in the cap is 10 MB,
  since those bytes no longer touch the shared localStorage budget.
- **A failed upload falls back to embedding, and says so.** Silently storing
  8 MB of base64 would be a worse surprise than the upload failing.
- **SVG is excluded** in both the bucket's `allowed_mime_types` and the client
  list. It can carry script, and on a public bucket the file is reachable by
  direct navigation on the storage origin — an `<img>` wouldn't execute it, the
  raw URL would. The client checks too so the user is told at pick time.
- **`noteId` is held in a ref** inside `NoteDocument`. ProseMirror builds its
  paste/drop handlers once at editor creation, so reading the prop directly
  would pin the value from that first render and file images under the wrong
  note — invisible until something cleans up by prefix.

The backfill (`migrateEmbeddedImages`) is the part that actually reclaims space,
since Phase 2 otherwise only changes where *new* images go. It runs unprompted
after sync on the dashboard, and three properties make that safe:

- **It never overwrites an edit made while it was running.** Uploads take
  seconds and the user is typing throughout; only blocks still byte-identical to
  what the pass started from are replaced. Anything they touched keeps their
  version and is retried next visit.
- **It writes only when something moved.** A write bumps `updatedAt` and pushes
  to every device, so a no-op pass that wrote anyway would turn housekeeping
  into sync traffic on every page load.
- **It caps at 25 images per pass**, holds a single-pass lock (two concurrent
  passes would upload twice and write a stale body over the first's rewrite),
  and never throws.

**Known gap, deliberate: deleting a note does not delete its images.** It can't
yet — a delete is a tombstone (007) precisely so it can be undone from the toast
or restored on another device, and an undo that returns with every image broken
is worse than an orphaned file. `deleteNoteAssets()` ships unused and ready; it
belongs in the hard-purge pass that retires tombstones past their retention
window, which is the first moment a note is genuinely unrecoverable. That makes
it Phase 3 work.

<details>
<summary>Original plan for this phase</summary>

Create a private Supabase Storage bucket `notebook-assets`, path
`{user_id}/{note_id}/{uuid}.{ext}`, RLS keyed on `auth.uid()` matching the first
path segment — the same uid-not-email rule the rest of the schema follows.

- **Upload path.** `NoteDocument.jsx`'s `onFilePick`/paste/drop handlers upload
  and store `{ src: <signed or public url>, storagePath, bytes }` instead of a
  data URI. Raise the per-image cap to ~10 MB once bytes stop entering
  localStorage.
- **Signed-out users keep base64.** The notebook must stay usable offline, so
  the data-URI path remains as the fallback rather than being deleted.
- **Migration.** A one-time pass on sign-in that walks notes for
  `src^="data:"`, uploads each, and rewrites the node. Idempotent; skip on
  failure and retry next session.
- **Orphans.** Deleting a note (soft-deleted per 1.1) should schedule its asset
  prefix for removal at hard-purge time, not immediately — a restore must still
  render its images.

</details>

---

### Phase 3 — Version history ✅ DONE (2026-08-26)

Shipped in `009_notebook_note_versions.sql`, `lib/notebook/versions.js`,
`lib/notebook/retention.js`, `components/notebook/HistoryPanel.jsx`, and both
notebook pages. 28 new tests; suite green at 566.

**Run `009` in the Supabase SQL editor.** Purely additive — an older client
never writes to the table, so ordering against the deploy doesn't matter.

**Why this phase was cheap:** each row holds a full copy of a note's content.
Before Phase 2 that could be megabytes of base64, so twenty versions of a note
with three screenshots would have been tens of megabytes. Images are URLs now,
so a version is a few kilobytes. Phase 2 is what made this affordable.

**Server-side and signed-in only.** Versions are not mirrored into localStorage
— the notebook already shares one ~5 MB budget across every note, and twenty
historical copies of each would recreate the exact problem Phase 2 solved.
Signed out, the safety net stays the JSON export; that's the same line sync
already draws. The menu items are hidden rather than disabled, since a greyed
row with no explanation is worse than no row.

Decisions worth keeping:

- **The daily checkpoint fires on OPEN, not on save.** What someone reaching for
  history wants back is the note as it was *before* today's editing. It marks
  the day before awaiting, so two tabs opening the same note can't both write,
  and clears the mark on failure so one flaky moment doesn't cost the day.
- **Restore is itself snapshotted first** (`pre-restore`), so restoring is
  undoable. An undo button that can't be undone is how people lose the thing
  they were trying to protect. The editor is remounted afterwards — updating
  `note` alone leaves TipTap holding the old document, and the next keystroke
  writes it straight back over what was just restored.
- **`deleteNote` takes the snapshot, not the call sites.** The note page, the
  dashboard and a replace-import all delete; a path that forgot would be a
  silent hole. The `pre-delete` copy deliberately outlives the note — the undo
  toast lasts eight seconds, this is for the regret that arrives later.
- **`listVersions` returns `{ versions, error }`, not a bare array.** Returning
  `[]` for both "none yet" and "request failed" is the `getQuizScoresDB` mistake
  documented in CLAUDE.md; here it would tell someone their safety net is empty
  when it is merely unreachable. The panel renders the two differently.
- **Retention is a database trigger, not client code.** A client-side trim is
  skippable by a stale tab, a failed request, or a future caller that forgets,
  and the failure mode is unbounded growth nobody notices.

**The Phase 2 orphan gap is now closed.** `purgeExpiredTombstones()` retires
tombstones past 30 days and deletes their images and version history at the same
time — the first moment a note is genuinely unrecoverable. It deletes assets and
versions *before* the row, because the row is the only record of the id: delete
it first and a failure orphans files nothing can ever find again, whereas this
ordering can only leave a retryable tombstone. Runs silently, once per browser
per day, and only marks the day once the query succeeds.

One bug the tests caught: `importNotes({mode:'replace'})` writes the replacement
store *before* retiring what it dropped, so `deleteNote` read an already-emptied
store and archived nothing. It now passes the body explicitly — a snapshot of an
empty note is worse than none, because it looks like a working safety net.

<details>
<summary>Original plan for this phase</summary>

New table:

```sql
create table if not exists public.notebook_note_versions (
  id bigint generated always as identity primary key,
  note_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content jsonb not null,
  created_at timestamptz not null default now(),
  reason text not null default 'autosave'  -- autosave | manual | pre-conflict | pre-import
);
```

Snapshot rules — cheap and predictable, no diffing engine:

- On the **first** remote push of a note in a given UTC day (daily snapshot).
- **Before** any destructive operation: conflict resolution, `importNotes` with
  `mode: 'replace'`, and delete.
- On explicit "Save a version" from the note menu.
- Keep the newest 20 per note; trim older ones on write.

UI: a "History" item in the note menu → right-hand drawer listing timestamps
with a preview, "Restore" (which itself snapshots the current state first, so
restore is undoable), and "Copy as new note".

</details>

---

### Phase 4 — Native to Quantum Codebook ✅ DONE (2026-08-26)

Shipped in `010_notebook_attachments.sql`, `lib/notebook/attachments.js`,
`components/notebook/AttachedNotes.jsx`, plus `Lesson.jsx`,
`ProjectWorkspace.jsx` and both notebook pages. 20 new tests; notebook scope
green at 115.

**Run `010` in the Supabase SQL editor.** Purely additive, so ordering against
the deploy doesn't matter. It adds `attached_to jsonb`, a partial index for the
"notes for this X" query, and a CHECK constraint rejecting a malformed
attachment at the boundary.

**The planned static guard isn't implementable, and wasn't built.** The plan
called for extending `npm run check:roster` to flag an `attached_to` lesson id
that no longer exists. It can't: attachments live in per-user rows and
check:roster is a static pass over repo files — it cannot see anyone's notes.
The protection is at render time instead. `resolveAttachment()` checks the id
against the live roster, so:

- a **renamed** lesson shows its *current* title, not the one stored at
  attach time;
- a **removed** lesson degrades to a plain label with no link, never a dead one
  — the label is still worth showing, because it's the note's own record of what
  it was about;
- it still appears in the dashboard's grouping, so those notes don't become
  unreachable by being filed under a heading that stopped rendering.

That behaviour is covered by tests, which is what the static guard was for.

Decisions worth keeping:

- **`label` is denormalized on purpose.** Lesson ids resolve through
  `LESSON_TITLES`, but project titles live inside the Projects page's data blob
  and aren't exported anywhere the notebook can cheaply read. Storing the label
  means the chip always has something true-ish; a fresh lookup wins where one
  exists.
- **A project note's starter code arrives as a runnable block**, not a fenced
  snippet. A snippet has to be copied into the Compiler to do anything; a block
  runs where it sits. That's the difference between a note *about* the
  experiment and a note that *is* the experiment.
- **`AttachedNotes` renders signed-out too.** Notes work without an account, so
  gating it would remove a working feature from exactly the people most likely
  to be reading a lesson for the first time.
- **`duplicateNote` carries the attachment.** Dropping it would quietly remove
  the copy from that lesson's note list.
- **The attachment label is searchable**, so finding your entanglement notes
  doesn't depend on remembering what you titled them.
- **No effect for the note list.** The store is localStorage — there's nothing
  to subscribe to, and creating a note navigates away — so it's a plain
  `useMemo`. An effect here would only have bought a second render pass (the
  same React Compiler lint that surfaced in Phase 0).

<details>
<summary>Original plan for this phase</summary>

This is the item that makes the notebook feel like part of the product rather
than a bundled app, and it is cheap relative to its effect.

- **Schema.** `alter table notebook_notes add column attached_to jsonb` —
  `{ kind: 'lesson' | 'project', id: '<lesson-id>' }`. Lesson ids are already
  canonical (`CLAUDE.md`: a lesson's id is its content file name), so this joins
  cleanly against the roster with no new identifier.
- **From the lesson.** A "Notes for this lesson" affordance in `Lesson.jsx`
  listing attached notes and offering "New note from this lesson", seeded with
  the lesson title, a link back, and the study template.
- **From the project.** "Create notebook from this project" in the project lab,
  seeded with the lab brief and its starter code — the code block arriving
  pre-populated is the moment the two features stop being separate.
- **In the notebook.** Group the sidebar by attachment alongside folders, and
  show the attachment as a chip on the note header.
- **Guard.** Extend `npm run check:roster` to flag an `attached_to` lesson id
  that no longer exists in the roster, so a renamed lesson does not silently
  orphan notes. *(Not implementable — see above.)*

</details>

---

### Phase 5 — Report mode, completed ✅ DONE (2026-08-26)

Shipped in `011_notebook_shares.sql`, `lib/notebook/report.js`,
`lib/notebook/sharing.js`, `components/notebook/ReportView.jsx`,
`pages/SharedNote.jsx`, plus `NotebookNote.jsx` and `App.jsx`. 33 new tests;
full suite green at 719.

**Run `011` in the Supabase SQL editor.** Purely additive; ordering doesn't
matter.

**The projection's one rule: nothing is dropped.** Any `##` heading that doesn't
match the frame lands in an Appendix with its heading intact. A view that
silently discarded a paragraph would be far worse than one that files it in the
wrong place, because the author has no way to notice. Several tests exist only
to check the total survives.

Decisions worth keeping:

- **Heading matching is generous.** People write "Abstract" for an objective and
  "Discussion" for an interpretation — the `lab-report` template itself seeds
  "Abstract" and "Results". Matching only canonical words would send most real
  notes to the Appendix and make the feature look broken.
- **Opening prose becomes the Objective.** The paragraph most notes start with
  reads as what you were trying to do; sending it to the Appendix would make an
  explanatory opening look like a leftover.
- **Code and circuit blocks are collected**, wherever they sat in the note.
  That's the fixed frame doing its job — a reader wants the circuit in one place
  and the program in another. It costs the interleaving of a note that
  alternates prose and code, which is why report mode is a *view* and never the
  editing surface.
- **`###` stays inside its parent section.** Promoting it would fragment
  something the author deliberately grouped.
- **Hints nudge, never block**, and say nothing about a missing circuit or code
  block — a theory write-up legitimately has neither, and nagging would train
  people to ignore the useful hints too. Interpretation leads, being the one
  most often skipped.
- **Both exporters follow the active view.** Exporting the raw note while report
  mode is on screen would hand back something that doesn't match what's visible.

**Sharing publishes a snapshot, not a live view.** A live view would keep
changing under whoever you sent the link to, and would need read access to the
owner-locked notes table. The stored payload is the *already-projected* report,
so a later change to the projection rules can never retroactively rearrange
something someone already shared. Re-publishing keeps the same slug, so a link
already sent keeps working; revoking deletes the row and the link 404s.

- **`publishShare` and `revokeShare` throw** — `lib/savedCode.js`'s policy, not
  `lib/progress.js`'s. Someone who believes they published will send the link to
  other people; someone who believes they revoked believes it is now dead.
  Reads (`getShare`, `fetchShared`) still swallow and warn.
- **A revoked link and a mistyped one look identical** to the viewer.
  Confirming a slug *used* to exist would leak that a report was published and
  then withdrawn.
- **Slugs avoid lookalike characters** (no 0/O, 1/l/I) — 22 chars of ~110 bits.
  These get read aloud and retyped.
- **A size cap with a reason.** Execution plots are base64 PNGs on the note —
  generated output, never covered by phase 2's upload path — so a figure-heavy
  report can get large. Postgres would take it; a phone would show a blank page.

**This is a secret-URL model, not an authorization model** — the same posture as
the assets bucket. Migration 011 says so at the policy, and it should be stated
wherever the product later leans harder on sharing.

<details>
<summary>Original plan for this phase</summary>

Given §0, this is finishing work, not new construction.

- **Report view** toggled from the note: renders the note through a fixed
  Objective / Method / Circuit / Code / Result / Interpretation / Conclusion
  frame, mapping `##` headings onto sections and listing anything unmatched under
  an "Appendix" so nothing is dropped.
- **Completeness hints** — an empty Interpretation is the section learners skip,
  and it is the one worth writing. Nudge, never block.
- **Reuse the existing exporters.** `noteToMarkdown` and `PrintDocument` already
  produce `.md` and PDF; point them at the report projection when report mode is
  active.
- **Share link** (the genuinely new piece): publish an immutable snapshot to a
  `notebook_shares` table with a random slug, served read-only at
  `/notebook/shared/:slug`. Must be explicit per-note, revocable, and must strip
  `lastResult` images if they contain anything user-uploaded that has not been
  moved to Storage. **Do not build this before Phase 2** — a share link that
  serves base64 blobs out of a jsonb column will not hold up.
  *(Built after Phase 2, as required. Prose images are public Storage URLs and
  render for anonymous viewers unchanged; execution plots are kept — they are
  the result a lab report exists to show — behind a 2 MB cap.)*

</details>

---

### Phase 6 — "Explain this" (P3, largest, gated)

Deliberately last: there is no AI backend today, so this is a new dependency,
a new key, a new cost centre and a new abuse surface — not a button.

Prerequisites before any UI work:

1. A `backend/app/routes/assist.py` behind `get_authenticated_user`, mirroring
   `execute.py`'s per-uid rate limiter and concurrency limiter.
2. A hard per-user daily budget, plus response truncation.
3. Server-built prompts only. The client sends a **block reference**, never a
   free-form prompt — otherwise the endpoint is an open LLM proxy attached to
   the user's own account.
4. Errors through `app/services/db_errors.py`-style handling: a plain sentence
   out, the real detail in the server log.

Then, narrowly scoped actions, in this order:

| Action | Input | Why first / later |
| --- | --- | --- |
| Explain this circuit | circuit JSON | Deterministic input, easy to evaluate |
| Explain this output | stdout + code | High value right after a confusing run |
| Debug this code | code + stderr | Needs care not to just restate the traceback |
| What should I try next? | note + attached lesson | Weakest grounding; do last |

Every response lands in the note as a clearly-labelled block, editable and
deletable, marked as AI-generated. It must never overwrite the user's text.

---

## 3. Sequencing

```
Phase 0  ██                      execute auth        P0  ~0.5d   fixes a broken feature  ✅ DONE
Phase 1  ██████                  sync + tombstones   P1  ~3d     stops data loss         ✅ DONE
Phase 2  ████                    assets → Storage    P1  ~2d     lifts the ceiling       ✅ DONE
Phase 3  ████                    version history     P2  ~2d     makes it safe           ✅ DONE
Phase 4  █████                   lesson/project link P2  ~2.5d   makes it native         ✅ DONE
Phase 5  ███                     report mode         P2  ~1.5d   mostly finishing        ✅ DONE
Phase 6  ██████████              AI assist           P3  ~5d+    new dependency          ← NEXT
```

Phases 0–3 are correctness and durability and should not be reordered around
Phase 6, however much more visible Phase 6 is. Phase 5's share link depends on
Phase 2. Phase 6 depends on nothing structurally but should not precede a
notebook whose contents cannot be lost.

---

## 4. Test obligations

Per `CLAUDE.md`, both suites are expected green before any commit.

- ~~`notebookStore.test.js`~~ ✅ 20 tests, jsdom (the store *is* a localStorage
  wrapper, so the Node default doesn't apply): tombstone round-trip, the
  no-resurrection case, offline delete replay, restore-past-tombstone, conflict
  copies, the no-copy-breeding guard, the legacy-note LWW fallback, status
  priority, storage grading, and quota-failure propagation from `writeStore`
  through `updateNote`.
- ~~`CodeBlock.test.jsx`~~ ✅ 5 tests (jsdom) + `executeCode.test.js` ✅ 12 tests
  (node): header sent and re-resolved per call, 401 → session-expired copy, a
  traceback is a *completed* request not a failure, and — signed out — no
  request from either the button or Ctrl+Enter, and nothing written to the note.
  Note this project runs vitest without `globals`, so a component suite must
  call Testing Library's `cleanup` itself.
- ~~`assets.test.js`~~ ✅ 19 tests + ~~`assetMigration.test.js`~~ ✅ 11 tests: the
  uid path prefix RLS depends on, upload refusals, partial-failure handling,
  `changed: false` on a no-op, and the mid-pass edit/delete races.
- ~~`versions.test.js`~~ ✅ 15 tests + ~~`retention.test.js`~~ ✅ 10 tests + 3 added
  to `notebookStore.test.js`: snapshot-never-throws, the daily once-a-day rule
  and its two-tab race, empty-vs-failed history, delete-snapshots-in-the-store,
  and the purge's asset-before-row ordering. Retention *trimming* is a database
  trigger and is therefore not covered by these — it can only be exercised
  against a real Postgres.
- ~~Extend `npm run check:roster` for Phase 4's `attached_to` ids.~~ Not
  possible — attachments are per-user data, check:roster is a static file pass.
  Covered by `attachments.test.js` (17 tests) at render time instead, plus 3
  round-trip tests in `notebookStore.test.js` (a field that serialized one way
  but not the other would silently detach every note on first sync).
- ~~`report.test.js`~~ ✅ 19 tests + ~~`sharing.test.js`~~ ✅ 14 tests: heading
  synonyms, the nothing-is-dropped guarantee, hint ordering, and the
  publish/revoke throw-vs-swallow split.
- Backend `test_assist.py` for Phase 6: 401 unauthenticated, 429 over budget,
  and rejection of a client-supplied free-form prompt.

## 5. Deliberately not doing

- **CRDT / operational transform for notes.** Real-time multi-device co-editing
  of one note is not a use case here; per-note conflict copies (1.2) solve the
  actual problem at a fraction of the cost.
- **Moving the source of truth to the server.** Local-first is why the notebook
  works offline and feels instant. Phases 1–3 make the *sync* trustworthy; they
  do not invert the model.
- **A graph view.** Backlinks already exist and carry most of the value; a graph
  is a demo feature until note counts are much higher.
