// Sync indicator for the notebook.
//
// The editor already reported a local save state ("Saving…" / "Saved"), but
// "Saved" meant only "written to this browser" — which is the one thing the
// user never doubted. What they cannot see, and what actually matters when two
// devices are involved, is whether the server has the edit. This component
// reports that half, and the note page renders it beside the local state so the
// two are never conflated.
//
// Deliberately quiet: `synced` is the resting state for a signed-in user and
// should not draw the eye. Only `conflict` and `error` are coloured.

import { Cloud, CloudOff, CloudUpload, RefreshCw, TriangleAlert, HardDrive } from 'lucide-react'
import { useSyncStatus } from '../../lib/notebook/useSyncStatus.js'

// One row per state so the label, icon and tone can't drift apart.
const PRESENTATION = {
  signedOut: {
    Icon: HardDrive,
    label: 'Local only',
    title: 'Notes are saved in this browser. Sign in to sync them across devices.',
    tone: 'muted',
  },
  offline: {
    Icon: CloudOff,
    label: 'Offline',
    title: "You're offline. Edits are saved here and will sync when the connection returns.",
    tone: 'muted',
  },
  pending: {
    Icon: CloudUpload,
    label: 'Pending',
    title: 'Saved on this device, waiting to reach the server.',
    tone: 'muted',
  },
  syncing: {
    Icon: RefreshCw,
    label: 'Syncing…',
    title: 'Sending changes to the server.',
    tone: 'busy',
  },
  synced: {
    Icon: Cloud,
    label: 'Synced',
    title: 'Everything on this device has reached the server.',
    tone: 'ok',
  },
  conflict: {
    Icon: TriangleAlert,
    label: 'Conflict',
    title: 'This note was edited on another device too. Both versions were kept.',
    tone: 'warn',
  },
  error: {
    Icon: CloudOff,
    label: 'Sync failed',
    title: 'Your work is saved in this browser, but the server rejected the last update.',
    tone: 'danger',
  },
}

export default function SyncStatus({ compact = false }) {
  const status = useSyncStatus()
  const view = PRESENTATION[status.state] || PRESENTATION.synced
  const { Icon } = view

  // Surface the queue depth only when there's something to report — "Pending"
  // alone reads as a stuck state, "Pending · 3" reads as work in progress.
  const outstanding = (status.pending || 0) + (status.pendingDeletes || 0)
  const label = status.state === 'pending' && outstanding > 1 ? `${view.label} · ${outstanding}` : view.label

  return (
    <span
      className={`nb-sync-pill nb-sync-${view.tone}${compact ? ' is-compact' : ''}`}
      title={view.title}
      role="status"
      aria-live="polite"
    >
      <Icon size={13} className={status.state === 'syncing' ? 'nb-sync-spin' : undefined} aria-hidden="true" />
      {/* Compact mode drops the text, so the state has to reach a screen
          reader some other way — the icon alone is aria-hidden. */}
      {compact ? <span className="sr-only">{`Sync status: ${label}`}</span> : <span className="nb-sync-label">{label}</span>}
    </span>
  )
}
