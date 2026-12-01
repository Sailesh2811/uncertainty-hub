import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'
import { AdminPageHeader } from '../../components/AdminLayout.jsx'
import {
  AdminCard,
  AdminEmpty,
  AdminError,
  AdminLoading,
  AdminTable,
  Pill,
  TimeAgo,
} from '../../components/admin/AdminPrimitives.jsx'
import { useAdminResource } from '../../lib/useAdminResource.js'
import { count, fetchUsers, initialsOf } from '../../lib/admin.js'

const PAGE_SIZE = 50
const SEARCH_DEBOUNCE_MS = 250

/**
 * The users list: search, filter, and a way into one account.
 *
 * THE FILTERS LIVE IN THE URL. An operator who finds a suspended account,
 * opens it, fixes something and comes back should land on the same filtered
 * page, and a back button that dumped them into an unfiltered list of every
 * account would make them redo the search every time. It also means a link to
 * "the suspended accounts" is a link.
 *
 * No role or suspension control on this screen. Both live on the detail page
 * instead, because a row is where you scan and a detail page is where you act:
 * a dropdown per row invites the mis-click that promotes the wrong person, and
 * neither action has anything to confirm against on a row.
 */
export default function AdminUsers() {
  const [params, setParams] = useSearchParams()

  const q = params.get('q') || ''
  const role = params.get('role') || 'all'
  const status = params.get('status') || 'all'
  const page = Math.max(0, Number(params.get('page') || 0))

  // The box is local state and the URL follows it, not the other way round:
  // writing a history entry per keystroke would make Back a character-by-
  // character rewind of the search.
  const [term, setTerm] = useState(q)
  useEffect(() => { setTerm(q) }, [q])

  useEffect(() => {
    if (term === q) return undefined
    const timer = setTimeout(() => {
      setParams(prev => {
        const next = new URLSearchParams(prev)
        if (term) next.set('q', term)
        else next.delete('q')
        next.delete('page')
        return next
      }, { replace: true })
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [term, q, setParams])

  const resource = useAdminResource(
    () => fetchUsers({ q, role, status, limit: PAGE_SIZE, offset: page * PAGE_SIZE }),
    [q, role, status, page],
  )

  function setFilter(key, value) {
    setParams(prev => {
      const next = new URLSearchParams(prev)
      if (value && value !== 'all') next.set(key, value)
      else next.delete(key)
      next.delete('page')
      return next
    })
  }

  function goToPage(value) {
    setParams(prev => {
      const next = new URLSearchParams(prev)
      if (value > 0) next.set('page', String(value))
      else next.delete('page')
      return next
    })
  }

  const users = resource.data?.users || []
  const total = resource.data?.total
  const hasMore = Number.isFinite(total)
    ? (page + 1) * PAGE_SIZE < total
    : users.length === PAGE_SIZE

  return (
    <>
      <AdminPageHeader
        title="Users"
        blurb="Every account, with the progress behind it. Open one to change a role or suspend it."
      />

      <AdminCard
        title={Number.isFinite(total) ? `${count(total)} accounts` : 'Accounts'}
        aside={
          <div className="admin-filters">
            <label className="admin-search">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                value={term}
                placeholder="Search name or email"
                onChange={e => setTerm(e.target.value)}
                aria-label="Search users by name or email"
              />
            </label>

            <select
              className="admin-select"
              value={role}
              onChange={e => setFilter('role', e.target.value)}
              aria-label="Filter by role"
            >
              <option value="all">All roles</option>
              <option value="learner">Learners</option>
              <option value="admin">Administrators</option>
            </select>

            <select
              className="admin-select"
              value={status}
              onChange={e => setFilter('status', e.target.value)}
              aria-label="Filter by status"
            >
              <option value="all">Any status</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        }
      >
        {resource.loading && <AdminLoading label="Loading accounts" />}
        {resource.error && <AdminError message={resource.error} onRetry={resource.reload} />}

        {resource.data && !users.length && (
          <AdminEmpty>
            {q || role !== 'all' || status !== 'all'
              ? 'No account matches these filters.'
              : 'There are no accounts yet.'}
          </AdminEmpty>
        )}

        {users.length > 0 && (
          <>
            <AdminTable
              head={
                <tr>
                  <th>Account</th>
                  <th>Role</th>
                  <th>Plan</th>
                  <th className="admin-col-right">Lessons</th>
                  <th className="admin-col-right">Projects</th>
                  <th className="admin-col-right">XP</th>
                  <th className="admin-col-right">Streak</th>
                  <th className="admin-col-right">Joined</th>
                </tr>
              }
            >
              {users.map(user => (
                <tr key={user.user_id}>
                  <td>
                    <Link className="admin-user-cell" to={`/admin/users/${user.user_id}`}>
                      {user.avatar_url
                        ? <img src={user.avatar_url} alt="" referrerPolicy="no-referrer" />
                        : <span className="admin-avatar" aria-hidden="true">
                            {initialsOf(user.full_name, user.email)}
                          </span>}
                      <span className="admin-user-copy">
                        <strong>{user.full_name || 'Unnamed learner'}</strong>
                        <small>{user.email || 'no email on file'}</small>
                      </span>
                    </Link>
                  </td>
                  <td>
                    {user.suspended_at
                      ? <Pill tone="danger">suspended</Pill>
                      : user.role === 'admin'
                        ? <Pill tone="accent">admin</Pill>
                        : <Pill>learner</Pill>}
                  </td>
                  <td>
                    {user.plan === 'pro' ? <Pill tone="accent">pro</Pill> : <Pill>free</Pill>}
                  </td>
                  <td className="admin-col-right">{count(user.lessons_completed)}</td>
                  <td className="admin-col-right">{count(user.projects_completed)}</td>
                  <td className="admin-col-right">{count(user.xp)}</td>
                  <td className="admin-col-right">{count(user.current_streak)}</td>
                  <td className="admin-col-right admin-dim"><TimeAgo iso={user.created_at} /></td>
                </tr>
              ))}
            </AdminTable>

            <div className="admin-pager">
              <button
                className="admin-button admin-button--quiet"
                disabled={page === 0}
                onClick={() => goToPage(page - 1)}
              >
                <ChevronLeft size={15} aria-hidden="true" /> Previous
              </button>
              <span className="admin-dim">
                {count(page * PAGE_SIZE + 1)}-{count(page * PAGE_SIZE + users.length)}
                {Number.isFinite(total) ? ` of ${count(total)}` : ''}
              </span>
              <button
                className="admin-button admin-button--quiet"
                disabled={!hasMore}
                onClick={() => goToPage(page + 1)}
              >
                Next <ChevronRight size={15} aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </AdminCard>
    </>
  )
}
