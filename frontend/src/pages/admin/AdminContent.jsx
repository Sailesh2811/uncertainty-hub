import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Unlink } from 'lucide-react'
import { AdminPageHeader } from '../../components/AdminLayout.jsx'
import {
  AdminCard,
  AdminEmpty,
  AdminError,
  AdminLoading,
  AdminTable,
  StatRow,
  StatTile,
  TimeAgo,
} from '../../components/admin/AdminPrimitives.jsx'
import { useConfirm } from '../../components/admin/useConfirm.jsx'
import { useAdminResource } from '../../lib/useAdminResource.js'
import {
  count,
  fetchLessonReport,
  fetchProjectReport,
  fetchShares,
  revokeShare,
} from '../../lib/admin.js'

// A tile still loading says so in words: a bare ellipsis read aloud is
// "horizontal ellipsis", which is not a state. The status region is the
// AdminLoading line under each card, so the tiles do not announce four times.
const PENDING = 'Loading'

const PAGE_SIZE = 50

/**
 * Content and moderation.
 *
 * Two halves, and they are different in kind. The moderation half is real:
 * published note shares are user-generated, publicly readable by anyone
 * holding the slug, and revoking one is an action with an effect. The audit
 * half is read-only by design, and this is the screen where that is worth
 * saying out loud.
 *
 * WHY THERE IS NO LESSON EDITOR HERE. The curriculum lives in git. There is
 * deliberately no content table for a foreign key to point at (see migration
 * 0001), because a database copy of the syllabus would be a second source of
 * truth that can disagree with the one readers actually see. So an admin
 * screen that edited lesson metadata would either be editing a copy nobody
 * reads, or it would need a new override table whose whole purpose is to
 * disagree with the repository. What the audit can honestly do instead is
 * report drift: content ids in the database that the deployed roster does not
 * contain.
 */
export default function AdminContent() {
  const [page, setPage] = useState(0)
  const shares = useAdminResource(
    () => fetchShares({ limit: PAGE_SIZE, offset: page * PAGE_SIZE }),
    [page],
  )
  const lessons = useAdminResource(fetchLessonReport, [])
  const projects = useAdminResource(fetchProjectReport, [])

  const [busySlug, setBusySlug] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [confirmDialog, confirm] = useConfirm()

  async function handleRevoke(share) {
    const confirmed = await confirm({
      title: `Revoke the share link for "${share.title || 'Untitled note'}"?`,
      body: 'The public URL stops working immediately. The author keeps the note itself: this unpublishes it, it does not delete anything they wrote.',
      confirmLabel: 'Revoke link',
      tone: 'danger',
    })
    if (confirmed === null) return

    setActionError(null)
    setBusySlug(share.slug)
    try {
      await revokeShare(share.slug)
      shares.reload()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusySlug(null)
    }
  }

  const rows = shares.data?.shares || []
  const total = shares.data?.total
  const hasMore = Number.isFinite(total)
    ? (page + 1) * PAGE_SIZE < total
    : rows.length === PAGE_SIZE

  const orphans = [
    ...(lessons.data?.orphans || []).map(id => ({ kind: 'lesson', id })),
    ...(projects.data?.orphans || []).map(id => ({ kind: 'project', id })),
  ]

  return (
    <>
      {confirmDialog}
      <AdminPageHeader
        title="Content"
        blurb="Moderate what learners have published, and audit the deployed catalogue."
      />

      <StatRow>
        <StatTile
          label="Published notes"
          value={shares.loading ? PENDING : count(total ?? rows.length)}
          hint="Live share links, readable by anyone holding the URL"
        />
        <StatTile
          label="Lessons deployed"
          value={lessons.loading ? PENDING : count(lessons.data?.lessons?.length)}
          hint="From backend/content, the one source"
        />
        <StatTile
          label="Projects on the roadmap"
          value={projects.loading ? PENDING : count(projects.data?.projects?.length)}
          hint="From the hand-written roster on both sides"
        />
        <StatTile
          label="Content drift"
          value={lessons.loading || projects.loading ? PENDING : count(orphans.length)}
          tone={orphans.length ? 'warning' : 'neutral'}
          hint="Ids with progress but no content"
        />
      </StatRow>

      <AdminCard
        title="Published notes"
        aside={<span className="admin-dim">Newest first</span>}
      >
        <p className="admin-footnote admin-footnote--lead">
          A share is a flattened, read-only copy of a note that its author chose to publish.
          Access control is the unguessable slug, so anyone holding the link can read it without
          signing in. Revoking removes the row, which is the only thing making it public.
        </p>

        {shares.loading && <AdminLoading label="Loading published notes" />}
        {shares.error && <AdminError message={shares.error} onRetry={shares.reload} />}
        {actionError && <AdminError message={actionError} />}

        {shares.data && rows.length === 0 && (
          <AdminEmpty>Nobody has published a note yet.</AdminEmpty>
        )}

        {rows.length > 0 && (
          <>
            <AdminTable
              head={
                <tr>
                  <th>Title</th>
                  <th>Author</th>
                  <th className="admin-col-right">Published</th>
                  <th className="admin-col-right">Updated</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              }
            >
              {rows.map(share => (
                <tr key={share.slug}>
                  <td>
                    {/* Opens the public page, which is the only view of a
                        share that exists. The admin API deliberately does not
                        return the report body: it is up to two megabytes of
                        note per row, and this is a list. */}
                    <a
                      className="admin-link"
                      href={`/notebook/shared/${share.slug}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {share.title || 'Untitled note'} <ExternalLink size={13} aria-hidden="true" />
                    </a>
                    <small className="admin-dim admin-mono admin-block">{share.slug}</small>
                  </td>
                  <td>
                    <Link className="admin-mono admin-link" to={`/admin/users/${share.user_id}`}>
                      {String(share.user_id).slice(0, 8)}
                    </Link>
                  </td>
                  <td className="admin-col-right admin-dim"><TimeAgo iso={share.created_at} /></td>
                  <td className="admin-col-right admin-dim"><TimeAgo iso={share.updated_at} /></td>
                  <td className="admin-col-right">
                    <button
                      type="button"
                      className="admin-button admin-button--danger admin-button--small"
                      disabled={busySlug !== null}
                      onClick={() => handleRevoke(share)}
                      aria-label={`Revoke share link for "${share.title || 'Untitled note'}"`}
                    >
                      <Unlink size={14} aria-hidden="true" />
                      {busySlug === share.slug ? 'Revoking' : 'Revoke'}
                    </button>
                  </td>
                </tr>
              ))}
            </AdminTable>

            {(page > 0 || hasMore) && (
              <div className="admin-pager">
                <button
                  className="admin-button admin-button--quiet"
                  disabled={page === 0}
                  onClick={() => setPage(p => Math.max(0, p - 1))}
                >
                  Previous
                </button>
                <span className="admin-dim">
                  {count(page * PAGE_SIZE + 1)}-{count(page * PAGE_SIZE + rows.length)}
                  {Number.isFinite(total) ? ` of ${count(total)}` : ''}
                </span>
                <button
                  className="admin-button admin-button--quiet"
                  disabled={!hasMore}
                  onClick={() => setPage(p => p + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </AdminCard>

      <AdminCard title="Catalogue audit">
        <p className="admin-footnote admin-footnote--lead">
          Lesson and project content lives in the repository and is deployed with the frontend, so
          it is read-only here. There is no content table in the database on purpose: a copy of the
          syllabus that could disagree with the one readers see would be a second source of truth.
          What this can check is the opposite direction, below.
        </p>

        {(lessons.loading || projects.loading) && <AdminLoading label="Checking the catalogue" />}
        {lessons.error && <AdminError message={lessons.error} onRetry={lessons.reload} />}
        {projects.error && <AdminError message={projects.error} onRetry={projects.reload} />}

        {!lessons.loading && !projects.loading && !lessons.error && !projects.error && (
          orphans.length === 0 ? (
            <AdminEmpty>
              No drift. Every lesson and project id in the database matches deployed content.
            </AdminEmpty>
          ) : (
            <AdminTable head={<tr><th>Kind</th><th>Id</th><th>What it means</th></tr>}>
              {orphans.map(item => (
                <tr key={`${item.kind}-${item.id}`}>
                  <td>{item.kind}</td>
                  <td className="admin-mono">{item.id}</td>
                  <td className="admin-dim">
                    {item.kind === 'lesson'
                      ? 'Learners have progress on a lesson id with no file in backend/content.'
                      : 'Learners have progress on a slug that is not in the project roster.'}
                  </td>
                </tr>
              ))}
            </AdminTable>
          )
        )}
      </AdminCard>
    </>
  )
}
