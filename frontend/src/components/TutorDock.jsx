// The tutor: a button at the foot of every lesson that opens a small chat.
// Socratic by construction on the server (it never states a knowledge check
// answer); this component only carries the conversation. Session storage
// keeps the thread per lesson so a page change inside a chapter does not
// lose it. Nothing here is persisted anywhere else.
//
// Messages are metered like code runs (use_tool 'tutor': a free allowance a
// day, then credits), so one line under the input says what the next message
// costs, read the same way the Compiler reads its run allowance. With billing
// off or the load failing the line is absent: the server still answers a
// refusal in the meter's own words.
import { useCallback, useEffect, useRef, useState } from 'react'
import { GraduationCap, Loader2, Send, Square, X } from 'lucide-react'
import { useSessionUser } from '../lib/useSessionUser.js'
import { askTutor, currentPageText, tutorEnabled, STARTERS, SITE_STARTERS } from '../lib/tutor.js'
import { MathContent } from './RichMathText'
import { getCatalogue, getMyBilling } from '../lib/billing.js'
import './TutorDock.css'

const key = id => `qcb-tutor-${id || 'site'}`

function load(id) {
  try { return JSON.parse(sessionStorage.getItem(key(id)) || '[]') } catch { return [] }
}

// What the next message costs, in one sentence; null when nothing is metered.
function describeTutorAllowance(meter, mine) {
  if (!meter || !mine) return null
  const cost = meter.cost || 0
  const credits = `${cost} ${cost === 1 ? 'credit' : 'credits'}`
  if (mine.pro && meter.free_per_day_pro == null) return 'Pro: messages are not counted.'
  const limit = mine.pro ? meter.free_per_day_pro : meter.free_per_day
  const left = Math.max(0, (limit || 0) - (mine.usage?.[meter.tool] || 0))
  if (left > 0) return `${left} of ${limit} free messages left today, then ${credits} each.`
  const balance = mine.balance ?? 0
  return balance < cost
    ? `Free messages used today. A message costs ${credits} and you have ${balance}.`
    : `Free messages used today. Each message costs ${credits} (balance ${balance}).`
}

export default function TutorDock({ lessonId }) {
  const user = useSessionUser()
  const [status, setStatus] = useState(null)
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState(() => load(lessonId))
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const title = typeof document !== 'undefined' ? document.title.split('|')[0].trim() : ''
  const starters = lessonId ? STARTERS : SITE_STARTERS
  const abortRef = useRef(null)
  const endRef = useRef(null)
  const inputRef = useRef(null)
  const fabRef = useRef(null)
  const wasOpen = useRef(false)
  const [cost, setCost] = useState(null)

  const loadCost = useCallback(async () => {
    try {
      const cat = await getCatalogue()
      const meter = cat?.enabled ? (cat.meters || []).find((m) => m.tool === 'tutor') : null
      setCost(meter ? describeTutorAllowance(meter, await getMyBilling()) : null)
    } catch {
      setCost(null)
    }
  }, [])

  // Read on opening and after each reply, so the count follows the reader.
  useEffect(() => {
    if (open && user) loadCost()
  }, [open, user, loadCost])

  // Opening puts the cursor in the question box; closing returns focus to
  // the button that opened the dock, so a keyboard reader is never dropped
  // at the top of the page.
  useEffect(() => {
    if (open) inputRef.current?.focus()
    else if (wasOpen.current) fabRef.current?.focus()
    wasOpen.current = open
  }, [open])

  useEffect(() => { tutorEnabled().then(setStatus) }, [])
  // Other surfaces open the dock with a question already started (Today's
  // "stuck on this?" line). An event rather than a prop, because the dock
  // lives in the shell and the asker lives in a page.
  useEffect(() => {
    const onAsk = (e) => { setOpen(true); if (e.detail?.draft) setDraft(e.detail.draft) }
    window.addEventListener('qcb:ask-sindhu', onAsk)
    return () => window.removeEventListener('qcb:ask-sindhu', onAsk)
  }, [])
  useEffect(() => { setMessages(load(lessonId)) }, [lessonId])
  useEffect(() => {
    try { sessionStorage.setItem(key(lessonId), JSON.stringify(messages)) } catch { /* private mode */ }
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages, lessonId])

  // Signed in, or a dev server that allows a signed-out browser (TUTOR_ALLOW_ANON).
  if (!status?.enabled || (!user && !status.anon)) return null

  async function send(text) {
    const q = (text || draft).trim()
    if (!q || busy) return
    setDraft(''); setError(null); setBusy(true)
    const history = [...messages, { role: 'user', content: q }]
    setMessages([...history, { role: 'assistant', content: '' }])
    const ctrl = new AbortController(); abortRef.current = ctrl
    try {
      await askTutor(
        { lessonId, pageText: currentPageText(), messages: history },
        (_chunk, full) => setMessages([...history, { role: 'assistant', content: full }]),
        ctrl.signal,
      )
    } catch (e) {
      if (e.name !== 'AbortError') { setError(e.message); setMessages(history) }
    } finally {
      setBusy(false); abortRef.current = null
      if (user) loadCost()
    }
  }

  function stop() { abortRef.current?.abort() }
  function clear() { setMessages([]); setError(null) }

  return (
    <>
      {!open && (
        <button ref={fabRef} type="button" className="tutor-fab" onClick={() => setOpen(true)}>
          <GraduationCap size={18} aria-hidden="true" /> Ask Sindhu
        </button>
      )}
      {open && (
        <section
          className="tutor-dock"
          aria-label="Sindhu, the tutor"
          onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false) } }}
        >
          <header className="tutor-head">
            <span className="tutor-title"><GraduationCap size={15} aria-hidden="true" /> Sindhu</span>
            <span className="tutor-sub">{title}</span>
            <div className="tutor-head-actions">
              {messages.length > 0 && <button type="button" className="tutor-link" onClick={clear}>Clear</button>}
              <button type="button" className="tutor-icon" onClick={() => setOpen(false)} aria-label="Close tutor"><X size={18} aria-hidden="true" /></button>
            </div>
          </header>

          {/* A chat log: new replies are read out as they land. */}
          <div className="tutor-body" role="log" aria-live="polite" aria-relevant="additions text" data-lenis-prevent>
            {messages.length === 0 && (
              <div className="tutor-intro">
                <p>{lessonId
                  ? 'I am Sindhu. I ask questions back. I will not hand you a knowledge check answer, but I will help you reason to it. Try one of these, or type your own.'
                  : 'I am Sindhu, the site tutor. Ask me what to learn next, how something here works, or where to find it.'}</p>
                <div className="tutor-starters">
                  {starters.map(s => <button key={s} type="button" className="tutor-starter" onClick={() => send(s)}>{s}</button>)}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`tutor-msg is-${m.role}`}>
                {m.role === 'assistant'
                  ? (m.content ? <MathContent>{m.content}</MathContent> : <Loader2 size={14} className="spin" aria-label="Thinking" />)
                  : m.content}
              </div>
            ))}
            {error && <p className="tutor-error" role="alert">{error}</p>}
            <div ref={endRef} />
          </div>

          <form className="tutor-form" onSubmit={e => { e.preventDefault(); send() }}>
            <textarea
              ref={inputRef}
              aria-label="Your question"
              className="tutor-input"
              rows={1}
              value={draft}
              placeholder={lessonId ? "Ask about this page…" : "Ask Sindhu…"}
              onChange={e => setDraft(e.target.value)}
              // Typing stays open while a reply streams; only sending waits.
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
              aria-describedby={cost ? 'tutor-cost' : undefined}
              maxLength={2000}
            />
            {busy
              ? <button type="button" className="tutor-send" onClick={stop} aria-label="Stop"><Square size={14} aria-hidden="true" /></button>
              : <button type="submit" className="tutor-send" disabled={!draft.trim()} aria-label="Send"><Send size={14} aria-hidden="true" /></button>}
          </form>
          {cost && <p id="tutor-cost" className="tutor-cost">{cost}</p>}
        </section>
      )}
    </>
  )
}
