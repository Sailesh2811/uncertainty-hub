import { MDXProvider } from '@mdx-js/react'
import * as provider from '@mdx-js/react'
import { evaluate } from '@mdx-js/mdx'
import { Component, startTransition, useEffect, useState } from 'react'
import rehypeKatex from 'rehype-katex'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import * as runtime from 'react/jsx-runtime'
import MathText from './MathText'
import { MathContent } from './RichMathText'

const compiledContentCache = new Map()

// Catches render-time errors thrown by compiled MDX (the evaluate() try/catch
// only covers compilation, not the component's own render). Reset via `key`.
class ContentErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="lesson-error">
          This section could not be displayed due to a formatting error.
        </div>
      )
    }
    return this.props.children
  }
}

function LessonContentSkeleton() {
  return (
    <div className="soft-panel" aria-busy="true" aria-label="Loading lesson content">
      <div className="skeleton-line skeleton-text" />
      <div className="skeleton-line skeleton-text" />
      <div className="skeleton-line skeleton-text-mid" />
      <div className="skeleton-line skeleton-text-short" />
    </div>
  )
}

function Formula({ value, label }) {
  return (
    <div className="lesson-formula-card">
      {label && <span className="lesson-formula-label">{label}</span>}
      <MathText value={value} block fallbackClassName="lesson-math-fallback" />
    </div>
  )
}

function GateSequence({ operations = [] }) {
  if (!Array.isArray(operations) || operations.length === 0) return null

  return (
    <div className="lesson-operation-row">
      {operations.map((operation, index) => {
        const targets = Array.isArray(operation.targets)
          ? operation.targets.map(target => `q${target}`).join(', ')
          : operation.target1 !== undefined && operation.target2 !== undefined
            ? `q${operation.target1}, q${operation.target2}`
            : operation.target !== undefined
              ? `q${operation.target}`
              : ''
        const hasControl = operation.control !== undefined
        const label = hasControl
          ? `${operation.gate} q${operation.control} -> ${targets}`
          : `${operation.gate}${targets ? ` ${targets}` : ''}`

        return (
          <span key={`${label}-${index}`} className="lesson-operation-pill">
            {label}
          </span>
        )
      })}
    </div>
  )
}

function Timeline({ items = [] }) {
  if (!Array.isArray(items) || items.length === 0) return null

  return (
    <div className="lesson-timeline">
      {items.map((item, index) => (
        <div className="lesson-timeline-item" key={`${item.year}-${index}`}>
          <div className="lesson-timeline-rail">
            <span className="lesson-timeline-dot" />
            {index < items.length - 1 && <span className="lesson-timeline-line" />}
          </div>
          <div className="lesson-timeline-content">
            {item.year && <span className="lesson-timeline-year">{item.year}</span>}
            {item.event && <p className="lesson-timeline-event">{item.event}</p>}
            {item.importance && <p className="lesson-timeline-importance">{item.importance}</p>}
          </div>
        </div>
      ))}
    </div>
  )
}

function Callout({ title, tone = 'note', children }) {
  return (
    <div className="lesson-callout" data-tone={tone}>
      {title && <p className="lesson-callout-title">{title}</p>}
      <div className="lesson-callout-body">{children}</div>
    </div>
  )
}

function TableWrapper(props) {
  return (
    <div className="lesson-table-wrap">
      <table {...props} />
    </div>
  )
}

function mathAwareElement(Tag) {
  return function MathAwareElement({ children, ...props }) {
    return (
      <Tag {...props}>
        <MathContent>{children}</MathContent>
      </Tag>
    )
  }
}

const mdxComponents = {
  Formula,
  GateSequence,
  Callout,
  Timeline,
  table: TableWrapper,
  MathText,
  p: mathAwareElement('p'),
  li: mathAwareElement('li'),
  td: mathAwareElement('td'),
  th: mathAwareElement('th'),
  strong: mathAwareElement('strong'),
  em: mathAwareElement('em'),
  h1: mathAwareElement('h1'),
  h2: mathAwareElement('h2'),
  h3: mathAwareElement('h3'),
  h4: mathAwareElement('h4'),
  blockquote: mathAwareElement('blockquote'),
}

export default function LessonContentRenderer({ source }) {
  const [compiledState, setCompiledState] = useState({
    key: '',
    Content: null,
    error: null,
  })
  const value = String(source ?? '').trim()
  const cachedContent = value ? compiledContentCache.get(value) : null

  useEffect(() => {
    let active = true
    if (!value || cachedContent) {
      return () => {
        active = false
      }
    }

    async function compileSource() {
      try {
        const module = await evaluate(
          {
            path: 'lesson-content.mdx',
            value,
          },
          {
            ...provider,
            ...runtime,
            baseUrl: import.meta.url,
            remarkPlugins: [remarkGfm, remarkMath],
            rehypePlugins: [rehypeKatex],
          },
        )

        if (!active) return

        compiledContentCache.set(value, module.default)
        startTransition(() => {
          setCompiledState({
            key: value,
            Content: module.default,
            error: null,
          })
        })
      } catch (compileError) {
        if (!active) return

        startTransition(() => {
          setCompiledState({
            key: value,
            Content: null,
            error: compileError instanceof Error ? compileError.message : 'Could not render lesson content.',
          })
        })
      }
    }

    compileSource()

    return () => {
      active = false
    }
  }, [cachedContent, value])

  const activeState =
    compiledState.key === value
      ? compiledState
      : {
        key: value,
        Content: null,
        error: null,
      }

  const Content = cachedContent || activeState.Content
  const error = activeState.error

  if (!value) return null

  if (error) {
    return (
      <div className="lesson-error">
        {error}
      </div>
    )
  }

  if (!Content) {
    return <LessonContentSkeleton />
  }

  return (
    <div className="lesson-prose">
      <ContentErrorBoundary key={value}>
        <MDXProvider components={mdxComponents}>
          <Content />
        </MDXProvider>
      </ContentErrorBoundary>
    </div>
  )
}
