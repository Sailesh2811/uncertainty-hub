import { useId, useState } from 'react'

// Per device, like a note in a margin: nothing scores it and nothing that
// counts reads it. Guarded because storage can be missing (private window,
// blocked site data), and then the note simply lasts as long as the page.
const KEY = 'qcb.openQuestionNotes'

function readNote(lessonId, index) {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || '{}')
    return typeof all?.[lessonId]?.[index] === 'string' ? all[lessonId][index] : ''
  } catch {
    return ''
  }
}

function writeNote(lessonId, index, text) {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || '{}') || {}
    const lesson = { ...(all[lessonId] || {}) }
    if (text.trim()) lesson[index] = text.slice(0, 2000)
    else delete lesson[index]
    all[lessonId] = lesson
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch { /* storage unavailable: the note lives for this visit only */ }
}

/**
 * A place to answer an open research question in your own words.
 *
 * Research lessons have no quiz, so the open questions were the one part of
 * the practice page with nothing to do: they were read and left. Writing a
 * position down, even two sentences, is the step that turns "the field has
 * not settled this" into "here is what I would test". It is not graded, and
 * the page says so, because a question nobody has answered has no key.
 */
export default function OpenQuestionNote({ lessonId, index }) {
  const id = useId()
  const [text, setText] = useState(() => readNote(lessonId, index))
  return (
    <div className="open-question-note">
      <label htmlFor={id} className="open-question-note-label">
        Your take (optional, kept on this device, not scored)
      </label>
      <textarea
        id={id}
        className="open-question-note-input"
        rows={3}
        maxLength={2000}
        value={text}
        placeholder="What would you expect, and what result would change your mind?"
        onChange={(e) => {
          setText(e.target.value)
          writeNote(lessonId, index, e.target.value)
        }}
      />
    </div>
  )
}
