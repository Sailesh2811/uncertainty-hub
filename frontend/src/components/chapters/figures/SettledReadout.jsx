import { useEffect, useRef, useState } from 'react'

/**
 * A polite live region for a figure's key result.
 *
 * A slider fires `input` on every pointer move, so a live region bound
 * straight to the readout would queue dozens of announcements per drag. This
 * one waits until the value has stopped changing for `delay` ms and then
 * announces the sentence once. A keyboard step settles after one delay too,
 * so each arrow press is read once.
 *
 * The region is rendered from the first paint with empty text: a live region
 * inserted at the same moment as its content is not announced by NVDA or
 * JAWS. The value at mount is not announced (it is already on the page, and
 * announcing it would read every figure aloud as the chapter loads). It is
 * visually hidden; the visible readout stays where it was.
 *
 * Usage: <SettledReadout text={`P(0) = ${p0.toFixed(2)}`} />
 */
export default function SettledReadout({ text, delay = 450 }) {
  const [spoken, setSpoken] = useState('')
  const initial = useRef(text)

  useEffect(() => {
    if (text === initial.current) return undefined
    initial.current = null
    const id = setTimeout(() => setSpoken(text), delay)
    return () => clearTimeout(id)
  }, [text, delay])

  return (
    <p className="sr-only" aria-live="polite" aria-atomic="true">
      {spoken}
    </p>
  )
}
