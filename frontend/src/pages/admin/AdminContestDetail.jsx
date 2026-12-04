import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Copy, Megaphone, Play, RotateCw, Square, Trash2, UserPlus, X } from 'lucide-react'
import { AdminPageHeader } from '../../components/AdminLayout.jsx'
import {
  AdminCard, AdminEmpty, AdminError, AdminLoading, AdminTable, Pill, StatRow, StatTile, TimeAgo,
} from '../../components/admin/AdminPrimitives.jsx'
import { useConfirm } from '../../components/admin/useConfirm.jsx'
import { useAdminResource } from '../../lib/useAdminResource.js'
import { KIND_LABEL } from '../../lib/proctoring.js'
import { count, percent, rate, timeAgo } from '../../lib/admin.js'
import {
  CONTEST_PHASE_META, deleteContest, endContestNow, fetchAdminContest, formatClock, formatDuration,
  inviteToContest, parseEmailList, releaseContestResults, removeContestInvite, resultsOut, startContestNow,
} from '../../lib/contests.js'

/**
 * /admin/contests/:contestId — one contest, start to finish.
 *
 * Laid out in the order an operator uses it: who is invited, then the one
 * button that matters right now (Start, End or Release, never more than one
 * primary action at a time), then how everyone is doing.
 *
 * While the contest is live the page refreshes itself every fifteen seconds,
 * because this is the screen an organiser keeps open on a second monitor for
 * the length of the contest, and a count of submissions that only moves when
 * they remember to press Refresh is a count they will misread.
 */

const LIVE_REFRESH_MS = 15_000

const STATUS_TONE = {
  submitted: 'success',
  active: 'accent',
  'timed out': 'warning',
  'not started': 'neutral',
}

export default function AdminContestDetail() {
  const { contestId } = useParams()
  const navigate = useNavigate()
  const detail = useAdminResource(() => fetchAdminContest(contestId), [contestId])
  const [actionError, setActionError] = useState(null)
  const [acting, setActing] = useState(false)
  const [confirmDialog, confirm] = useConfirm()

  const contest = detail.data?.contest
  const phase = contest?.phase
  const reload = detail.reload

  useEffect(() => {
    if (phase !== 'open') return undefined
    const id = setInterval(reload, LIVE_REFRESH_MS)
    return () => clearInterval(id)
  }, [phase, reload])

  // `confirmation` is the ConfirmDialog's options: a title, the consequence
  // in a sentence, and the verb on the button.
  async function act(fn, { confirmation, after } = {}) {
    if (confirmation) {
      const ok = await confirm(confirmation)
      if (ok === null) return
    }
    setActing(true)
    setActionError(null)
    try {
      const result = await fn()
      after?.(result)
      reload()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setActing(false)
    }
  }

  if (detail.loading && !detail.data) return <AdminLoading label="Loading contest" />
  if (detail.error && !detail.data) return <AdminError message={detail.error} onRetry={reload} />

  const participants = detail.data.participants
  const meta = CONTEST_PHASE_META[phase] || CONTEST_PHASE_META.draft
  const isPublic = contest.visibility === 'public'

  return (
    <>
      {confirmDialog}
      <Link to="/admin/contests" className="admin-link admin-back"><ArrowLeft size={14} aria-hidden="true" /> All contests</Link>
      <AdminPageHeader
        title={contest.title}
        blurb={contest.description || `Draws from the "${contest.test_id}" test.`}
      >
        <Pill tone={meta.tone}>{meta.label}</Pill>
        <button className="admin-button admin-button--quiet" onClick={reload} disabled={detail.loading}>
          <RotateCw size={14} aria-hidden="true" /> Refresh
        </button>
      </AdminPageHeader>

      {actionError && <div className="admin-state admin-state--error" role="alert">{actionError}</div>}

      <ContestNumbers contest={contest} participants={participants} isPublic={isPublic} />

      <LifecycleCard contest={contest} participants={participants} acting={acting} act={act}
        isPublic={isPublic} onDeleted={() => navigate('/admin/contests')} />

      {isPublic ? (
        <AdminCard title="Who can take it">
          <p className="admin-footnote">
            Public: no invites needed. Anyone signed in can enter while the window is open.
          </p>
        </AdminCard>
      ) : (
        <InviteCard contest={contest} participants={participants} acting={acting} act={act} />
      )}

      <ResultsCard contest={contest} participants={participants} orphans={detail.data.orphan_sessions} isPublic={isPublic} />
    </>
  )
}

// ── headline numbers ───────────────────────────────────────────────────────

function ContestNumbers({ contest, participants, isPublic }) {
  const started = participants.filter(p => p.status !== 'not started').length
  const submitted = participants.filter(p => p.status === 'submitted')
  const graded = submitted.filter(p => p.score !== null && p.total)
  const passed = graded.filter(p => p.passed).length
  const meanScore = graded.length
    ? graded.reduce((sum, p) => sum + p.score / p.total, 0) / graded.length
    : null

  return (
    <StatRow>
      {isPublic
        ? <StatTile label="Entrants" value={count(participants.length)} hint="Accounts that entered." />
        : <StatTile label="Invited" value={count(participants.length)} hint="Addresses on the list." />}
      <StatTile label="Started" value={count(started)} hint="Pressed Start at least once." />
      <StatTile label="Submitted" value={count(submitted.length)}
        hint="Locked and graded by the server, including anyone graded out when time ran out." />
      <StatTile label="Pass rate" value={percent(rate(passed, graded.length))}
        hint={`At the ${Math.round(contest.pass_mark * 100)}% pass mark, among graded attempts.`}
        tone={graded.length ? 'success' : 'neutral'} />
      <StatTile label="Mean score" value={percent(meanScore)} hint="Average share of questions answered correctly." />
    </StatRow>
  )
}

// ── the one button that matters now ────────────────────────────────────────

function LifecycleCard({ contest, participants, acting, act, onDeleted, isPublic }) {
  const [windowMinutes, setWindowMinutes] = useState(() => Math.max(contest.duration_minutes + 15, 30))
  const link = `${window.location.origin}/assessment/contest/${contest.slug}`
  const [copied, setCopied] = useState('')
  const [now] = useState(() => Date.now())
  const opensLater = contest.started_at && new Date(contest.started_at).getTime() > now
  // Only an invite contest needs somebody on the list before it can start;
  // the server skips that check for a public one.
  const needsInvites = !isPublic && participants.length === 0

  function copyLink() {
    if (!navigator.clipboard) {
      setCopied('Copy is not available here. Select the link and copy it by hand.')
      return
    }
    navigator.clipboard.writeText(link).then(() => {
      setCopied('Link copied.')
      setTimeout(() => setCopied(''), 2000)
    }).catch(() => setCopied('Could not copy. Select the link and copy it by hand.'))
  }

  return (
    <AdminCard title="Run the contest">
      <dl className="admin-contest-rules">
        <div><dt>Per participant</dt><dd>{contest.duration_minutes} min</dd></div>
        <div><dt>Questions</dt><dd>{contest.question_count ?? 'All'}</dd></div>
        <div><dt>Order</dt><dd>{contest.shuffle ? 'Shuffled per person' : 'Fixed'}</dd></div>
        <div><dt>Pass mark</dt><dd>{Math.round(contest.pass_mark * 100)}%</dd></div>
        <div><dt>Who</dt><dd>{isPublic ? 'Everyone signed in' : 'By invitation'}</dd></div>
        <div><dt>Proctored</dt><dd>{contest.proctored ? 'Yes, fullscreen and a record' : 'No'}</dd></div>
        {contest.started_at && (
          <div><dt>{opensLater ? 'Opens' : 'Opened'}</dt><dd>{new Date(contest.started_at).toLocaleString()}</dd></div>
        )}
        {contest.ends_at && <div><dt>Closes</dt><dd>{new Date(contest.ends_at).toLocaleString()}</dd></div>}
      </dl>

      <p className="admin-footnote">
        Link for participants: <span className="admin-mono">{link}</span>{' '}
        <button type="button" className="admin-button admin-button--quiet admin-button--small" onClick={copyLink}>
          <Copy size={12} aria-hidden="true" /> Copy link
        </button>{' '}
        <span role="status">{copied}</span>
      </p>

      {contest.phase === 'scheduled' && (
        <div className="admin-lifecycle">
          <p className="admin-lifecycle-scheduled">
            Scheduled. Opens {contest.started_at ? new Date(contest.started_at).toLocaleString() : 'at its start time'}
            {contest.ends_at && `, closes ${new Date(contest.ends_at).toLocaleString()}`}.
            {' '}{isPublic
              ? 'Anyone signed in can enter during that window.'
              : `The ${participants.length} invited ${participants.length === 1 ? 'address' : 'addresses'} can enter during that window.`}
          </p>
        </div>
      )}

      {contest.phase === 'draft' && (
        <div className="admin-lifecycle">
          <label className="admin-field">
            <span>Keep the door open for (minutes)</span>
            <input className="admin-input" type="number" min={1} max={720} value={windowMinutes}
              onChange={e => setWindowMinutes(e.target.value)} />
            <small>
              Participants can start any time in this window. Each gets {contest.duration_minutes} minutes,
              cut short if the window closes first. After it closes, nobody can get in.
            </small>
          </label>
          <div className="admin-form-actions">
            <button type="button" className="admin-button admin-button--danger" disabled={acting}
              onClick={() => act(() => deleteContest(contest.id), {
                confirmation: {
                  title: `Delete the draft "${contest.title}"?`,
                  body: isPublic ? 'The draft is removed. This cannot be undone.' : 'Its invite list goes with it. This cannot be undone.',
                  confirmLabel: 'Delete draft',
                  tone: 'danger',
                },
                after: onDeleted,
              })}>
              <Trash2 size={14} aria-hidden="true" /> Delete draft
            </button>
            <button type="button" className="admin-button" disabled={acting || needsInvites}
              aria-describedby={needsInvites ? 'admin-start-needs' : undefined}
              onClick={() => act(() => startContestNow(contest.id, Number(windowMinutes)), {
                confirmation: {
                  title: `Start "${contest.title}" now?`,
                  body: isPublic
                    ? `Anyone signed in can enter for the next ${windowMinutes} minutes. The rules cannot be edited after this.`
                    : `${participants.length} invited ${participants.length === 1 ? 'person' : 'people'} can enter for the next ${windowMinutes} minutes. The rules cannot be edited after this.`,
                  confirmLabel: 'Start contest',
                },
              })}>
              <Play size={14} aria-hidden="true" /> Start contest now
            </button>
          </div>
          {needsInvites && (
            <p className="admin-footnote" id="admin-start-needs">Invite somebody first: an invite contest cannot start with an empty list.</p>
          )}
        </div>
      )}

      {contest.phase === 'open' && (
        <div className="admin-lifecycle">
          <p className="admin-lifecycle-live">
            Live. Closes in <LiveCountdown until={contest.ends_at} />.{' '}
            {isPublic
              ? 'Anyone signed in can enter until then.'
              : `Only the ${participants.length} invited ${participants.length === 1 ? 'address' : 'addresses'} can get in.`}
          </p>
          <div className="admin-form-actions">
            <button type="button" className="admin-button admin-button--danger" disabled={acting}
              onClick={() => act(() => endContestNow(contest.id), {
                confirmation: {
                  title: 'End the contest now?',
                  body: 'Nobody else can start, and anyone still answering is stopped. Their last saved answers are graded.',
                  confirmLabel: 'End now',
                  tone: 'danger',
                },
              })}>
              <Square size={14} aria-hidden="true" /> End now
            </button>
          </div>
        </div>
      )}

      {contest.phase === 'closed' && !contest.results_released_at && (
        <div className="admin-lifecycle">
          <p className="admin-footnote">
            {isPublic
              ? 'Closed. A public contest unseals on its own when its window closes, so participants can already see results. Releasing also grades anyone who walked away before submitting, on their last saved answers.'
              : 'Closed. Scores are sealed until you release them. Releasing also grades anyone who walked away before submitting, on their last saved answers.'}
          </p>
          <div className="admin-form-actions">
            <button type="button" className="admin-button" disabled={acting}
              onClick={() => act(() => releaseContestResults(contest.id), {
                confirmation: {
                  title: 'Release results?',
                  body: 'Every participant will see their score and the leaderboard. Anyone who walked away is graded on their last saved answers first.',
                  confirmLabel: 'Release results',
                },
              })}>
              <Megaphone size={14} aria-hidden="true" /> Release results
            </button>
          </div>
        </div>
      )}

      {contest.results_released_at && (
        <p className="admin-footnote">Results released {timeAgo(contest.results_released_at)}. Participants can see their score and the leaderboard.</p>
      )}
    </AdminCard>
  )
}

function LiveCountdown({ until }) {
  const target = useMemo(() => new Date(until).getTime(), [until])
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  return <strong className="admin-mono">{formatClock((target - now) / 1000)}</strong>
}

// ── invites ────────────────────────────────────────────────────────────────

function InviteCard({ contest, participants, acting, act }) {
  const [text, setText] = useState('')
  const [report, setReport] = useState(null)
  const emails = parseEmailList(text)
  const locked = contest.phase === 'closed'

  return (
    <AdminCard title="Who can take it" aside={`${participants.length} invited`}>
      {!locked && (
        <div className="admin-invite">
          <label className="admin-field admin-field--wide">
            <span>Add people by email</span>
            <textarea className="admin-input admin-mono" rows={4} value={text}
              onChange={e => setText(e.target.value)}
              placeholder={'ada@example.com\nbob@example.com, carol@example.com'} />
            <small>
              Paste a list: one per line, or separated by commas or spaces. Each person signs in with that
              address to enter. They do not need an account yet.
            </small>
          </label>
          <div className="admin-form-actions">
            <button type="button" className="admin-button" disabled={acting || emails.length === 0}
              onClick={() => act(() => inviteToContest(contest.id, emails), {
                after: result => { setReport(result); setText('') },
              })}>
              <UserPlus size={14} aria-hidden="true" /> Invite {emails.length || ''}
            </button>
          </div>
          {report && (
            <p className="admin-footnote" role="status">
              Added {report.added.length}.
              {report.already_invited.length > 0 && ` ${report.already_invited.length} were already on the list.`}
              {report.rejected.length > 0 && (
                <span className="admin-warn"> Not an address: {report.rejected.join(', ')}.</span>
              )}
            </p>
          )}
        </div>
      )}

      {participants.length === 0 ? (
        <AdminEmpty>Nobody is invited yet. The contest cannot start until somebody is.</AdminEmpty>
      ) : (
        <ul className="admin-invite-list">
          {participants.map(p => (
            <li key={p.email}>
              <span className="admin-mono">{p.email}</span>
              {p.name && <span className="admin-dim"> {p.name}</span>}
              {!locked && p.status === 'not started' && (
                <button type="button" className="admin-invite-remove" aria-label={`Remove ${p.email} from the invite list`}
                  disabled={acting}
                  onClick={() => act(() => removeContestInvite(contest.id, p.email))}>
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </AdminCard>
  )
}

// ── results ────────────────────────────────────────────────────────────────

/** One participant's leave events (0024): the total, then each kind it holds. */
function ProctorRecord({ record, started }) {
  if (!started) return <span className="admin-dim">·</span>
  if (!record?.total) return <span className="admin-dim">None</span>
  return (
    <>
      <span className="admin-mono">{record.total}</span>
      {Object.entries(record.by_kind).map(([kind, n]) => (
        <span key={kind} className="admin-dim admin-block">{KIND_LABEL[kind] || kind}: {n}</span>
      ))}
    </>
  )
}

function ResultsCard({ contest, participants, orphans, isPublic }) {
  const rows = useMemo(() => [...participants].sort((a, b) => {
    // Ranked rows first in rank order, then everyone who has not finished, by
    // address. The operator scanning this wants the podium and the stragglers,
    // and a flat alphabetical list buries both.
    if (a.rank && b.rank) return a.rank - b.rank
    if (a.rank) return -1
    if (b.rank) return 1
    return (a.email || '').localeCompare(b.email || '')
  }), [participants])

  if (contest.phase === 'draft') return null

  return (
    <AdminCard title="Attempts" aside={resultsOut(contest) ? 'Visible to participants' : 'Sealed from participants'}>
      <AdminTable
        head={(
          <tr>
            <th>Rank</th>
            <th>Participant</th>
            <th>Status</th>
            <th className="admin-col-right">Points</th>
            <th className="admin-col-right">Score</th>
            <th>Time taken</th>
            <th>Submitted</th>
            {contest.proctored && <th>Proctoring record</th>}
          </tr>
        )}
      >
        {rows.map(p => (
          <tr key={p.email || p.user_id} className={p.status === 'not started' ? 'admin-row-quiet' : ''}>
            <td className="admin-mono">{p.rank ?? '·'}</td>
            <td>
              {p.name || <span className="admin-mono">{p.email}</span>}
              {p.name && <span className="admin-dim admin-mono admin-block">{p.email}</span>}
            </td>
            <td><Pill tone={STATUS_TONE[p.status] || 'neutral'}>{p.status}</Pill></td>
            <td className="admin-col-right admin-mono">{p.points ?? '·'}</td>
            <td className="admin-col-right">
              {p.score !== null && p.score !== undefined ? `${p.score}/${p.total}` : '·'}
              {p.passed && <span className="admin-dim admin-block">passed</span>}
            </td>
            <td>{formatDuration(p.seconds_taken)}</td>
            <td className="admin-dim"><TimeAgo iso={p.submitted_at} /></td>
            {contest.proctored && <td><ProctorRecord record={p.proctor} started={Boolean(p.started_at)} /></td>}
          </tr>
        ))}
      </AdminTable>
      {rows.length === 0 && (
        <AdminEmpty>
          {isPublic
            ? 'Nobody has entered yet.'
            : 'Nobody is invited yet.'}
        </AdminEmpty>
      )}
      <p className="admin-footnote">
        Scores are computed by the server from each participant&apos;s raw answers. Ranked by points, then
        score, then time taken. Points: 100 per correct answer plus up to 50 for speed.
        &quot;Timed out&quot; means the clock ran out and the participant never came back; releasing results
        grades those on their last saved answers.
      </p>
      {contest.proctored && (
        <p className="admin-footnote">
          The proctoring record is what the participant&apos;s browser reported while their clock ran: one switch away
          counts once even when several signals fire together. It is evidence, not a verdict. A phone call and a
          looked-up answer look the same here, and nothing in it changes a score.
        </p>
      )}
      {orphans?.length > 0 && (
        <p className="admin-footnote admin-warn">
          {`${orphans.length} attempt${orphans.length === 1 ? '' : 's'} belong to accounts no longer on the invite list. Their scores still count.`}
        </p>
      )}
    </AdminCard>
  )
}
