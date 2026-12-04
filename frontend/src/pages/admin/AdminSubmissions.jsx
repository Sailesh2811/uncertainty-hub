import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Download } from 'lucide-react'
import { AdminPageHeader } from '../../components/AdminLayout.jsx'
import {
  AdminCard,
  AdminEmpty,
  AdminError,
  AdminLoading,
  AdminTable,
  TimeAgo,
} from '../../components/admin/AdminPrimitives.jsx'
import { useAdminResource } from '../../lib/useAdminResource.js'
import { count, fetchSubmissions } from '../../lib/admin.js'
import { formatBytes, submissionLink } from '../../lib/assessment/projectUploads.js'

const PAGE_SIZE = 50

/**
 * Project submissions (0023): every file a learner handed in from the
 * assessment page, newest first, for review.
 *
 * Read-only on purpose. A submission grants nothing, so there is nothing to
 * approve here; reviewing is opening the file. The list comes from the admin
 * API (read as the calling admin, through 0023's admin SELECT policy), and a
 * file opens through a one-minute signed link that Storage issues to an admin
 * under the bucket's admin read policy. Nothing is ever made public.
 */
export default function AdminSubmissions() {
  const [page, setPage] = useState(0)
  const list = useAdminResource(
    () => fetchSubmissions({ limit: PAGE_SIZE, offset: page * PAGE_SIZE }),
    [page],
  )
  const [openError, setOpenError] = useState(null)
  const [opening, setOpening] = useState(null)

  async function open(row) {
    setOpenError(null)
    setOpening(row.id)
    try {
      window.location.assign(await submissionLink(row))
    } catch (err) {
      setOpenError(err.message)
    } finally {
      setOpening(null)
    }
  }

  const rows = list.data?.submissions || []
  const total = list.data?.total
  const hasMore = Number.isFinite(total)
    ? (page + 1) * PAGE_SIZE < total
    : rows.length === PAGE_SIZE

  return (
    <>
      <AdminPageHeader
        title="Submissions"
        blurb="Project files learners handed in from the assessment page."
      />

      <AdminCard title="Handed in" aside={<span className="admin-dim">Newest first</span>}>
        <p className="admin-footnote admin-footnote--lead">
          Files live in a private bucket. Download makes a link that works for one minute and only for
          you. A learner can withdraw a submission, which removes it from this list. Handed in times,
          sizes and types are recorded by the server, not by the learner&apos;s browser.
        </p>
        <p className="admin-footnote">
          Treat every file as untrusted: it is whatever the learner uploaded. Open notebooks and ZIP
          archives on a machine you do not mind, and run submitted code only in a sandbox such as the
          Compiler, never on your own computer.
        </p>

        {list.loading && <AdminLoading label="Loading submissions" />}
        {list.error && <AdminError message={list.error} onRetry={list.reload} />}
        {openError && <AdminError message={openError} />}

        {list.data && rows.length === 0 && (
          <AdminEmpty>Nobody has handed in a project yet.</AdminEmpty>
        )}

        {rows.length > 0 && (
          <>
            <AdminTable
              head={
                <tr>
                  <th>Submission</th>
                  <th>Learner</th>
                  <th>File</th>
                  <th className="admin-col-right">Handed in</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              }
            >
              {rows.map(row => (
                <tr key={row.id}>
                  <td>
                    {row.title}
                    {row.note && <small className="admin-dim admin-block">{row.note}</small>}
                  </td>
                  <td>
                    <Link className="admin-link" to={`/admin/users/${row.user_id}`}>
                      {row.name || row.email || String(row.user_id).slice(0, 8)}
                    </Link>
                    {row.name && row.email && <small className="admin-dim admin-mono admin-block">{row.email}</small>}
                  </td>
                  <td>
                    <span className="admin-mono">{row.file_name}</span>
                    <small className="admin-dim admin-block">{formatBytes(row.file_size)}</small>
                  </td>
                  <td className="admin-col-right admin-dim"><TimeAgo iso={row.created_at} /></td>
                  <td className="admin-col-right">
                    <button
                      type="button"
                      className="admin-button admin-button--small"
                      disabled={opening !== null}
                      onClick={() => open(row)}
                      aria-label={`Download "${row.title}"`}
                    >
                      <Download size={14} aria-hidden="true" />
                      {opening === row.id ? 'Opening' : 'Download'}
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
    </>
  )
}
