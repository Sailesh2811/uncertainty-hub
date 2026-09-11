import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ShieldOff, ShieldCheck, UserCog } from 'lucide-react'
import { AdminPageHeader } from '../../components/AdminLayout.jsx'
import {
  AdminCard,
  AdminEmpty,
  AdminError,
  AdminLoading,
  AdminTable,
  Pill,
  StatRow,
  StatTile,
} from '../../components/admin/AdminPrimitives.jsx'
import { useAdminResource } from '../../lib/useAdminResource.js'
import { useAdminStatus } from '../../lib/adminContext.js'
import { useAuthUser } from '../../lib/authContext.js'
import {
  count,
  fetchUser,
  idToTitle,
  initialsOf,
  percent,
  rate,
  setUserRole,
  setUserSuspension,
  slugToTitle,
  timeAgo,
} from '../../lib/admin.js'

/**
 * One account: who they are, what they have done, and the two things an
 * administrator can change about them.
 *
 * Both actions confirm before they fire, and both say in the confirmation what
 * they actually do. That matters most for suspension, which is easy to read as
 * a ban and is not one: it removes the account from the product on the next
 * page load and refuses it at the admin API, but it does not revoke a live
 * access token and does not stop the writes the notebook makes straight to
 * PostgREST. The copy below says so rather than letting the button imply more.
 */
export default function AdminUserDetail() {
  const { userId } = useParams()
  const me = useAuthUser()
  const status = useAdminStatus()
  const resource = useAdminResource(() => fetchUser(userId), [userId])

  const [pending, setPending] = useState(null)
  const [actionError, setActionError] = useState(null)

  const user = resource.data?.user
  // The API refuses a self-edit and so does the database trigger. Disabling
  // the controls here means the operator never gets as far as a rejection for
  // something the screen could have told them up front.
  const isSelf = user && me && user.user_id === me.id

  async function act(kind, fn) {
    setActionError(null)
    setPending(kind)
    try {
      await fn()
      resource.reload()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setPending(null)
    }
  }

  function changeRole(nextRole) {
    const verb = nextRole === 'admin' ? 'Promote' : 'Demote'
    const detail = nextRole === 'admin'
      ? 'They will be able to read every account, every learner\'s progress, and change roles and suspensions.'
      : 'They will lose access to the admin portal immediately.'
    if (!window.confirm(`${verb} ${user.full_name || user.email}?\n\n${detail}`)) return
    act('role', () => setUserRole(userId, nextRole))
  }

  function changeSuspension(nextSuspended) {
    if (!nextSuspended) {
      if (!window.confirm(`Restore ${user.full_name || user.email}? They will be able to sign in again.`)) return
      act('suspend', () => setUserSuspension(userId, false))
      return
    }
    const reason = window.prompt(
      'Suspend this account.\n\n'
      + 'They will be signed out on their next page load and refused by the admin API. '
      + 'This does not revoke a token already in flight, and it does not delete anything they have made.\n\n'
      + 'Reason (optional, seen only by administrators):',
      '',
    )
    // A cancelled prompt returns null; an empty string is a deliberate "no
    // reason given" and should still go through.
    if (reason === null) return
    act('suspend', () => setUserSuspension(userId, true, reason))
  }

  if (resource.loading) return <AdminLoading label="Loading this account" />
  if (resource.error) return <AdminError message={resource.error} onRetry={resource.reload} />
  if (!user) return <AdminEmpty>No such account.</AdminEmpty>

  const { lessons = [], quizzes = [], projects = [], login_days: loginDays = [] } = resource.data

  return (
    <>
      <AdminPageHeader
        title={user.full_name || 'Unnamed learner'}
        blurb={user.email || 'No email on file'}
      >
        <Link className="admin-button admin-button--quiet" to="/admin/users">
          <ArrowLeft size={15} aria-hidden="true" /> All users
        </Link>
      </AdminPageHeader>

      <AdminCard>
        <div className="admin-identity">
          {user.avatar_url
            ? <img className="admin-identity-avatar" src={user.avatar_url} alt="" referrerPolicy="no-referrer" />
            : <span className="admin-identity-avatar admin-avatar" aria-hidden="true">
                {initialsOf(user.full_name, user.email)}
              </span>}

          <div className="admin-identity-copy">
            <p className="admin-identity-line">
              {user.suspended_at
                ? <Pill tone="danger">suspended {timeAgo(user.suspended_at)}</Pill>
                : user.role === 'admin'
                  ? <Pill tone="accent">administrator</Pill>
                  : <Pill>learner</Pill>}
              <span className="admin-dim">Joined {timeAgo(user.created_at)}</span>
              <span className="admin-mono admin-dim">{user.user_id}</span>
            </p>
            {user.suspended_reason && (
              <p className="admin-suspend-reason">Reason: {user.suspended_reason}</p>
            )}
          </div>

          <div className="admin-identity-actions">
            {isSelf ? (
              <p className="admin-dim admin-selfnote">
                This is your own account. An administrator cannot change their own
                role or suspension, so that the last admin cannot lock themselves out.
              </p>
            ) : (
              <>
                <button
                  className="admin-button"
                  disabled={pending !== null}
                  onClick={() => changeRole(user.role === 'admin' ? 'learner' : 'admin')}
                >
                  <UserCog size={15} aria-hidden="true" />
                  {user.role === 'admin' ? 'Demote to learner' : 'Make administrator'}
                </button>
                <button
                  className={`admin-button ${user.suspended_at ? '' : 'admin-button--danger'}`}
                  disabled={pending !== null}
                  onClick={() => changeSuspension(!user.suspended_at)}
                >
                  {user.suspended_at
                    ? <><ShieldCheck size={15} aria-hidden="true" /> Restore account</>
                    : <><ShieldOff size={15} aria-hidden="true" /> Suspend account</>}
                </button>
              </>
            )}
          </div>
        </div>

        {actionError && <AdminError message={actionError} />}
        {status && !status.isAdmin && (
          <AdminError message="Your own administrator access has changed. Reload the page." />
        )}
      </AdminCard>

      <StatRow>
        <StatTile label="Lessons completed" value={count(user.lessons_completed)}
          hint={`${count(user.lessons_passed)} by quiz, ${count(user.lessons_explored)} by reading`} />
        <StatTile label="Projects completed" value={count(user.projects_completed)}
          hint={`${count(user.projects_in_progress)} still open`} />
        <StatTile label="Quiz pass rate" value={percent(rate(user.quiz_passes, user.quiz_attempts))}
          hint={`${count(user.quiz_attempts)} attempts`} />
        <StatTile label="XP" value={count(user.xp)} hint="Derived, never stored" />
        <StatTile label="Current streak" value={count(user.current_streak)}
          hint={`Longest ${count(user.longest_streak)}, ${count(user.active_days)} active days`} />
      </StatRow>

      <div className="admin-grid-2">
        <AdminCard title="Lessons completed" aside={<span className="admin-dim">{count(lessons.length)}</span>}>
          {lessons.length === 0
            ? <AdminEmpty>This account has not completed a lesson.</AdminEmpty>
            : (
              <AdminTable head={<tr><th>Lesson</th><th>How</th><th className="admin-col-right">When</th></tr>}>
                {lessons.map(row => (
                  <tr key={row.lesson_id}>
                    <td>{idToTitle(row.lesson_id)}</td>
                    <td>
                      <Pill tone={row.source === 'quiz' ? 'success' : 'accent'}>
                        {row.source === 'quiz' ? 'knowledge check' : 'read to the end'}
                      </Pill>
                    </td>
                    <td className="admin-col-right admin-dim">{timeAgo(row.completed_at)}</td>
                  </tr>
                ))}
              </AdminTable>
            )}
        </AdminCard>

        <AdminCard title="Projects" aside={<span className="admin-dim">{count(projects.length)}</span>}>
          {projects.length === 0
            ? <AdminEmpty>This account has not opened a project.</AdminEmpty>
            : (
              <AdminTable head={<tr><th>Project</th><th>Status</th><th className="admin-col-right">Steps</th><th className="admin-col-right">Touched</th></tr>}>
                {projects.map(row => (
                  <tr key={row.project_slug}>
                    <td>{slugToTitle(row.project_slug)}</td>
                    <td>
                      <Pill tone={row.status === 'completed' ? 'success' : 'neutral'}>{row.status.replace('_', ' ')}</Pill>
                    </td>
                    <td className="admin-col-right">{count((row.completed_steps || []).length)}</td>
                    <td className="admin-col-right admin-dim">{timeAgo(row.updated_at)}</td>
                  </tr>
                ))}
              </AdminTable>
            )}
        </AdminCard>
      </div>

      <div className="admin-grid-2">
        <AdminCard title="Quiz attempts" aside={<span className="admin-dim">newest {count(quizzes.length)}</span>}>
          {quizzes.length === 0
            ? <AdminEmpty>No knowledge check attempted.</AdminEmpty>
            : (
              <AdminTable head={<tr><th>Lesson</th><th className="admin-col-right">Score</th><th></th><th className="admin-col-right">When</th></tr>}>
                {quizzes.map((row, index) => (
                  <tr key={`${row.lesson_id}-${row.submitted_at}-${index}`}>
                    <td>{idToTitle(row.lesson_id)}</td>
                    <td className="admin-col-right admin-mono">{row.score}/{row.total}</td>
                    <td><Pill tone={row.passed ? 'success' : 'danger'}>{row.passed ? 'pass' : 'fail'}</Pill></td>
                    <td className="admin-col-right admin-dim">{timeAgo(row.submitted_at)}</td>
                  </tr>
                ))}
              </AdminTable>
            )}
        </AdminCard>

        <AdminCard
          title="Days on the platform"
          aside={<span className="admin-dim">newest {count(loginDays.length)}</span>}
        >
          {loginDays.length === 0
            ? <AdminEmpty>This account has never opened the app.</AdminEmpty>
            : (
              <>
                {/* Dates, printed as dates. They are whole UTC days in the
                    database (login_days), and rendering them in the viewer's
                    local time would shift an evening session onto the wrong
                    square — the same reason the learner's own calendar reads
                    them as UTC. */}
                <ul className="admin-daylist">
                  {loginDays.map(day => <li key={day} className="admin-mono">{day}</li>)}
                </ul>
                <p className="admin-dim admin-daynote">
                  UTC days the app was opened, newest first. Lesson completions are
                  not copied here: they are the list on the left.
                </p>
              </>
            )}
        </AdminCard>
      </div>
    </>
  )
}
