// Lightweight markdown renderer for notebook text blocks.
//
// Deliberately small (no remark/MDX pipeline) — it covers the subset learners
// actually use in notes: headings, lists, checklists, blockquotes, rules,
// fenced code, inline emphasis/code/links, and LaTeX via KaTeX
// (inline `$...$`, block `$$...$$`). Math reuses the app's <MathText/>.

import MathText from '../MathText.jsx'
import { MathContent } from '../RichMathText.jsx'

// ── inline parsing ────────────────────────────────────────────────────────────
// Find the earliest inline token and render around it, recursively.
const INLINE_RE =
  /(\$[^$\n]+?\$)|(`[^`\n]+?`)|(\*\*[^*\n]+?\*\*)|(\*[^*\n]+?\*)|(\[[^\]\n]+?\]\([^)\n]+?\))/

function renderInline(text, keyBase) {
  const nodes = []
  let rest = text
  let i = 0

  while (rest.length) {
    const m = rest.match(INLINE_RE)
    if (!m) {
      nodes.push(<MathContent key={`${keyBase}-plain-${i++}`}>{rest}</MathContent>)
      break
    }
    if (m.index > 0) {
      nodes.push(<MathContent key={`${keyBase}-plain-${i++}`}>{rest.slice(0, m.index)}</MathContent>)
    }
    const token = m[0]
    const key = `${keyBase}-${i++}`

    if (token.startsWith('$')) {
      nodes.push(<MathText key={key} value={token.slice(1, -1)} />)
    } else if (token.startsWith('`')) {
      nodes.push(
        <code key={key} className="nb-inline-code">
          {token.slice(1, -1)}
        </code>
      )
    } else if (token.startsWith('**')) {
      nodes.push(<strong key={key}>{renderInline(token.slice(2, -2), key)}</strong>)
    } else if (token.startsWith('*')) {
      nodes.push(<em key={key}>{renderInline(token.slice(1, -1), key)}</em>)
    } else {
      const linkMatch = token.match(/^\[([^\]]+?)\]\(([^)]+?)\)$/)
      nodes.push(
        <a key={key} href={linkMatch[2]} target="_blank" rel="noopener noreferrer" className="nb-link">
          <MathContent>{linkMatch[1]}</MathContent>
        </a>
      )
    }
    rest = rest.slice(m.index + token.length)
  }

  return nodes
}

// ── block parsing ─────────────────────────────────────────────────────────────
const HEADING_RE = /^(#{1,6})\s+(.*)$/
const UL_RE = /^[-*]\s+(.*)$/
const CHECK_RE = /^[-*]\s+\[([ xX])\]\s+(.*)$/
const OL_RE = /^\d+\.\s+(.*)$/
const HR_RE = /^(-{3,}|\*{3,}|_{3,})$/

export default function MarkdownView({ markdown = '' }) {
  if (!markdown.trim()) {
    return <p className="nb-md-empty">Empty note. Click to start writing…</p>
  }

  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let i = 0
  let key = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    // blank line → spacing
    if (!trimmed) {
      i++
      continue
    }

    // fenced code ```
    if (trimmed.startsWith('```')) {
      const code = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        code.push(lines[i])
        i++
      }
      i++ // closing fence
      blocks.push(
        <pre key={key++} className="nb-md-pre">
          <code>{code.join('\n')}</code>
        </pre>
      )
      continue
    }

    // block math $$ ... $$
    if (trimmed.startsWith('$$')) {
      const buf = []
      // same-line close: $$ x $$
      const inline = trimmed.slice(2)
      if (inline.trim().endsWith('$$') && inline.trim().length > 2) {
        buf.push(inline.trim().slice(0, -2))
        i++
      } else {
        if (inline.trim()) buf.push(inline)
        i++
        while (i < lines.length && !lines[i].trim().endsWith('$$')) {
          buf.push(lines[i])
          i++
        }
        if (i < lines.length) {
          const last = lines[i].trim()
          if (last !== '$$') buf.push(last.slice(0, -2))
          i++
        }
      }
      blocks.push(<MathText key={key++} value={buf.join('\n')} block className="nb-md-blockmath" />)
      continue
    }

    // heading
    const h = line.match(HEADING_RE)
    if (h) {
      const level = Math.min(h[1].length, 4)
      const Tag = `h${level}`
      blocks.push(
        <Tag key={key++} className={`nb-md-h nb-md-h${level}`}>
          {renderInline(h[2], `h${key}`)}
        </Tag>
      )
      i++
      continue
    }

    // horizontal rule
    if (HR_RE.test(trimmed)) {
      blocks.push(<hr key={key++} className="nb-md-hr" />)
      i++
      continue
    }

    // blockquote (consecutive > lines)
    if (trimmed.startsWith('>')) {
      const quote = []
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quote.push(lines[i].trim().replace(/^>\s?/, ''))
        i++
      }
      blocks.push(
        <blockquote key={key++} className="nb-md-quote">
          {renderInline(quote.join(' '), `q${key}`)}
        </blockquote>
      )
      continue
    }

    // checklist / unordered list / ordered list
    if (CHECK_RE.test(trimmed) || UL_RE.test(trimmed) || OL_RE.test(trimmed)) {
      const ordered = OL_RE.test(trimmed) && !CHECK_RE.test(trimmed) && !UL_RE.test(trimmed)
      const items = []
      while (i < lines.length) {
        const t = lines[i].trim()
        const cm = t.match(CHECK_RE)
        const um = t.match(UL_RE)
        const om = t.match(OL_RE)
        if (cm) {
          items.push(
            <li key={items.length} className="nb-md-check">
              <input type="checkbox" checked={cm[1].toLowerCase() === 'x'} readOnly />
              <span>{renderInline(cm[2], `c${key}-${items.length}`)}</span>
            </li>
          )
        } else if (um) {
          items.push(<li key={items.length}>{renderInline(um[1], `u${key}-${items.length}`)}</li>)
        } else if (om) {
          items.push(<li key={items.length}>{renderInline(om[1], `o${key}-${items.length}`)}</li>)
        } else {
          break
        }
        i++
      }
      const ListTag = ordered ? 'ol' : 'ul'
      blocks.push(
        <ListTag key={key++} className={`nb-md-list${ordered ? ' nb-md-ol' : ''}`}>
          {items}
        </ListTag>
      )
      continue
    }

    // paragraph (gather consecutive plain lines). The current line reached this
    // branch by failing every block rule above, so consume it unconditionally —
    // this guarantees `i` always advances and the outer loop can never stall on
    // a line that no branch claims (e.g. `#tag` / `###`, a `#` not part of a
    // heading, which HEADING_RE rejects). Subsequent lines stop at block starts.
    const para = [trimmed]
    i++
    while (i < lines.length) {
      const t = lines[i].trim()
      if (
        !t ||
        HEADING_RE.test(t) ||
        t.startsWith('>') ||
        t.startsWith('```') ||
        t.startsWith('$$') ||
        HR_RE.test(t) ||
        CHECK_RE.test(t) ||
        UL_RE.test(t) ||
        OL_RE.test(t)
      ) {
        break
      }
      para.push(t)
      i++
    }
    blocks.push(
      <p key={key++} className="nb-md-p">
        {renderInline(para.join(' '), `p${key}`)}
      </p>
    )
  }

  return <div className="nb-md">{blocks}</div>
}
