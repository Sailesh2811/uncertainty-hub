import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, RotateCw } from 'lucide-react'
import { AdminPageHeader } from '../../components/AdminLayout.jsx'
import {
  AdminCard, AdminEmpty, AdminError, AdminLoading, AdminTable, Pill, TimeAgo,
} from '../../components/admin/AdminPrimitives.jsx'
import { useAdminResource } from '../../lib/useAdminResource.js'
import { count } from '../../lib/admin.js'
import {
  CONTEST_PHASE_META, createContest, fetchAdminContests, fetchAssessmentTests, slugify,
} from '../../lib/contests.js'

/**
 * /admin/contests — every contest, and the form that makes a new one.
 *
 * A new contest is always a draft. It is invisible to everyone on its list
 * until an admin presses Start on its own page, which is where the invites are
 * added too: writing the rules and naming the people are two separate acts,
 * and folding them into one form would make "I pasted the list before I'd
 * finished the rules" publish a half-written contest.
 */

const LOCAL_ZONE = (() => {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'browser time zone' } catch { return 'browser time zone' }
})()

export default function AdminContests() {
  const list = useAdminResource(fetchAdminContests)
  const [showForm, setShowForm] = useState(false)

  return (
    <>
      <AdminPageHeader
        title="Contests"
        blurb="Timed tests, by invitation or open to everyone signed in. The server grades every answer, so the key never reaches a participant's browser."
      >
        <button className="admin-button admin-button--quiet" onClick={list.reload} disabled={list.loading}>
          <RotateCw size={14} aria-hidden="true" /> Refresh
        </button>
        <button type="button" className="admin-button" onClick={() => setShowForm(v => !v)} aria-expanded={showForm}>
          <Plus size={14} aria-hidden="true" /> New contest
        </button>
      </AdminPageHeader>

      {showForm && <CreateContestForm onCancel={() => setShowForm(false)} />}

      <AdminCard title="All contests" aside={list.data ? `${list.data.contests.length}` : null}>
        {list.loading && !list.data ? (
          <AdminLoading label="Loading contests" />
        ) : list.error ? (
          <AdminError message={list.error} onRetry={list.reload} />
        ) : list.data.contests.length === 0 ? (
          <AdminEmpty>No contests yet. Create one, then invite people by email or make it public, and press Start or give it an opening time.</AdminEmpty>
        ) : (
          <AdminTable
            head={(
              <tr>
                <th>Contest</th>
                <th>State</th>
                <th>Who</th>
                <th className="admin-col-right">Invited</th>
                <th className="admin-col-right">Started</th>
                <th className="admin-col-right">Submitted</th>
                <th>Length</th>
                <th>Created</th>
              </tr>
            )}
          >
            {list.data.contests.map(contest => {
              const phase = CONTEST_PHASE_META[contest.phase] || CONTEST_PHASE_META.draft
              return (
                <tr key={contest.id}>
                  <td>
                    <Link className="admin-link" to={`/admin/contests/${contest.id}`}>{contest.title}</Link>
                    <span className="admin-dim admin-mono admin-block">{contest.slug}</span>
                  </td>
                  <td>
                    <Pill tone={phase.tone}>{phase.label}</Pill>
                    {contest.results_released_at && <span className="admin-dim admin-block">Results out</span>}
                  </td>
                  <td>{contest.visibility === 'public' ? 'Everyone' : 'By invitation'}</td>
                  <td className="admin-col-right">{contest.visibility === 'public' ? '·' : count(contest.invited)}</td>
                  <td className="admin-col-right">{count(contest.started)}</td>
                  <td className="admin-col-right">{count(contest.submitted)}</td>
                  <td>{contest.duration_minutes} min</td>
                  <td className="admin-dim"><TimeAgo iso={contest.created_at} /></td>
                </tr>
              )
            })}
          </AdminTable>
        )}
      </AdminCard>
    </>
  )
}

function CreateContestForm({ onCancel }) {
  const navigate = useNavigate()
  const tests = useAdminResource(fetchAssessmentTests)
  const [form, setForm] = useState({
    title: '',
    slug: '',
    slugTouched: false,
    description: '',
    test_id: '',
    duration_minutes: 30,
    question_count: '',
    shuffle: true,
    pass_mark: 70,
    visibility: 'invite',
    proctored: false,
    starts_at: '',
    window_minutes: 180,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const set = (key, value) => setForm(prev => {
    const next = { ...prev, [key]: value }
    // The slug follows the title until the admin edits it themselves.
    if (key === 'title' && !prev.slugTouched) next.slug = slugify(value)
    if (key === 'slug') next.slugTouched = true
    return next
  })

  const chosenTest = tests.data?.tests.find(t => t.id === form.test_id)

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const { contest } = await createContest({
        title: form.title.trim(),
        slug: form.slug.trim(),
        description: form.description.trim() || null,
        test_id: form.test_id,
        duration_minutes: Number(form.duration_minutes),
        question_count: form.question_count === '' ? null : Number(form.question_count),
        shuffle: form.shuffle,
        pass_mark: Number(form.pass_mark) / 100,
        visibility: form.visibility,
        proctored: form.proctored,
        starts_at: form.starts_at ? new Date(form.starts_at).toISOString() : null,
        window_minutes: form.starts_at ? Number(form.window_minutes) : null,
      })
      navigate(`/admin/contests/${contest.id}`)
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <AdminCard title="New contest">
      <form className="admin-form" onSubmit={submit}>
        <label className="admin-field">
          <span>Title</span>
          <input className="admin-input" required maxLength={160} value={form.title}
            onChange={e => set('title', e.target.value)} placeholder="Spring Quantum Cup, round 1" />
        </label>

        <label className="admin-field">
          <span>Link name</span>
          <input className="admin-input admin-mono" required maxLength={80} pattern="[a-z0-9][a-z0-9_\-]*"
            value={form.slug} onChange={e => set('slug', e.target.value.toLowerCase())} />
          <small>
            Lowercase letters, numbers, hyphens and underscores. Participants open{' '}
            <span className="admin-mono">/assessment/contest/{form.slug || '…'}</span>
          </small>
        </label>

        <label className="admin-field admin-field--wide">
          <span>Instructions <em>(optional)</em></span>
          <textarea className="admin-input" rows={3} maxLength={2000} value={form.description}
            onChange={e => set('description', e.target.value)}
            placeholder="Shown on the briefing page before a participant starts." />
        </label>

        <label className="admin-field admin-field--wide">
          <span>Test</span>
          {tests.error ? (
            <AdminError message={tests.error} onRetry={tests.reload} />
          ) : (
            <select className="admin-select" required value={form.test_id}
              onChange={e => set('test_id', e.target.value)} disabled={!tests.data}>
              <option value="">{tests.data ? 'Choose a test' : 'Loading tests…'}</option>
              {tests.data?.tests.map(t => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.question_count} questions: {t.types.join(', ')})
                </option>
              ))}
            </select>
          )}
          {chosenTest?.types.includes('code') && (
            <small className="admin-warn">
              This test has code questions. Each participant&apos;s program is run on the server when they submit.
            </small>
          )}
        </label>

        <label className="admin-field">
          <span>Time per participant (minutes)</span>
          <input className="admin-input" type="number" required min={1} max={600}
            value={form.duration_minutes} onChange={e => set('duration_minutes', e.target.value)} />
        </label>

        <label className="admin-field">
          <span>Questions per participant</span>
          <input className="admin-input" type="number" min={1} max={chosenTest?.question_count || 200}
            value={form.question_count} onChange={e => set('question_count', e.target.value)}
            placeholder={chosenTest ? `All ${chosenTest.question_count}` : 'All'} />
        </label>

        <label className="admin-field">
          <span>Pass mark (%)</span>
          <input className="admin-input" type="number" required min={1} max={100}
            value={form.pass_mark} onChange={e => set('pass_mark', e.target.value)} />
        </label>

        <label className="admin-check">
          <input type="checkbox" checked={form.shuffle} onChange={e => set('shuffle', e.target.checked)} />
          <span>Shuffle question order for each participant</span>
        </label>

        <label className="admin-check">
          <input type="checkbox" checked={form.visibility === 'public'} onChange={e => set('visibility', e.target.checked ? 'public' : 'invite')} />
          <span>Public: anyone signed in can enter, no invites, results unseal when the window closes</span>
        </label>

        <label className="admin-check">
          <input type="checkbox" checked={form.proctored} onChange={e => set('proctored', e.target.checked)} />
          <span>
            Proctored exam: taken in fullscreen with copy and paste off; tab switches, leaving fullscreen,
            copy and paste are recorded for you on the results screen. Listed under Proctored exams. Scores are not affected.
          </span>
        </label>

        <label className="admin-field">
          <span>Opens at <em>(leave empty to start by hand)</em></span>
          <input className="admin-input" type="datetime-local" value={form.starts_at}
            onChange={e => set('starts_at', e.target.value)} />
          <small>Your local time ({LOCAL_ZONE}).</small>
        </label>

        <label className="admin-field">
          <span>Window length (minutes)</span>
          <input className="admin-input" type="number" min={1} max={10080} disabled={!form.starts_at}
            value={form.window_minutes} onChange={e => set('window_minutes', e.target.value)} />
          <small>{form.starts_at ? 'How long the door stays open after it opens.' : 'Only for a scheduled contest: set an opening time first.'}</small>
        </label>

        {error && <div className="admin-state admin-state--error admin-field--wide" role="alert">{error}</div>}

        <div className="admin-form-actions">
          <button type="button" className="admin-button admin-button--quiet" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="admin-button" disabled={saving || !form.test_id}>
            {saving ? 'Creating…' : form.starts_at ? 'Schedule contest' : 'Create draft'}
          </button>
        </div>
      </form>
    </AdminCard>
  )
}
