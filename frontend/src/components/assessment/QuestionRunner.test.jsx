/**
 * @vitest-environment jsdom
 *
 * The practice runner's contracts that a refactor could quietly break: the
 * multiple choice is a real radio group, answers survive a remount through
 * sessionStorage, Order and Match work without dragging, and submitting
 * locks the answers and offers a way forward.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('@monaco-editor/react', () => ({
  default: ({ value }) => <textarea data-testid="editor" defaultValue={value} />,
}))
vi.mock('../circuit/VizDock.jsx', () => ({ default: () => <div data-testid="vizdock" /> }))

const { default: QuestionRunner } = await import('./QuestionRunner.jsx')

const MCQ = {
  type: 'mcq',
  id: 'm1',
  prompt: 'Which gate flips |0⟩ to |1⟩?',
  options: [{ id: 'a', label: 'X' }, { id: 'b', label: 'Z' }],
  correctOptionId: 'a',
  explanation: 'X is the bit flip.',
}

const ORDER = {
  type: 'order',
  id: 'o1',
  prompt: 'Order the steps.',
  steps: [{ id: 's2', text: 'Second' }, { id: 's1', text: 'First' }],
  correctOrder: ['s1', 's2'],
}

const MATCH = {
  type: 'match',
  id: 'x1',
  prompt: 'Match them.',
  left: [{ id: 'l1', label: 'Zero' }],
  right: [{ id: 'r1', label: 'Always 0' }],
  correctMap: { l1: 'r1' },
}

function mount(items, props = {}) {
  return render(
    <MemoryRouter>
      <QuestionRunner mode="test" title="Gates" items={items} runKey="test:gates" onFinish={vi.fn()} {...props} />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  sessionStorage.clear()
  window.matchMedia = window.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  Element.prototype.scrollIntoView = Element.prototype.scrollIntoView || function () {}
})
afterEach(cleanup)

describe('QuestionRunner', () => {
  it('renders multiple choice as a radio group with the chosen option checked', () => {
    mount([MCQ])
    const group = screen.getByRole('radiogroup')
    const radios = within(group).getAllByRole('radio')
    expect(radios).toHaveLength(2)
    fireEvent.click(radios[0])
    expect(radios[0].checked).toBe(true)
    expect(radios[1].checked).toBe(false)
  })

  it('keeps answers in this tab across a remount', () => {
    mount([MCQ])
    fireEvent.click(screen.getAllByRole('radio')[1])
    cleanup()
    mount([MCQ])
    expect(screen.getAllByRole('radio')[1].checked).toBe(true)
  })

  it('shows the pass mark before submitting', () => {
    mount([MCQ])
    expect(screen.getByText(/pass: 1 of 1 \(70%\)/i)).toBeTruthy()
  })

  it('locks answers on submit and offers Try again and Back', async () => {
    mount([MCQ])
    fireEvent.click(screen.getAllByRole('radio')[1])
    fireEvent.click(screen.getByRole('button', { name: /submit 1 answers/i }))
    expect(await screen.findByRole('heading', { name: /0 of 1 correct\. not passed yet/i })).toBeTruthy()
    expect(screen.getAllByRole('radio').every(r => r.disabled)).toBe(true)
    expect(screen.getByText('Correct answer')).toBeTruthy()
    expect(screen.getByText('Your answer')).toBeTruthy()
    expect(screen.getByRole('button', { name: /try again/i })).toBeTruthy()
    expect(screen.getByRole('link', { name: /back to assessment/i })).toBeTruthy()
    expect(sessionStorage.getItem('qcb:assessment-run:test:gates')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /try again/i }))
    expect(screen.getAllByRole('radio').every(r => !r.checked && !r.disabled)).toBe(true)
  })

  it('reorders steps with visible Move buttons, no drag needed', () => {
    mount([ORDER])
    const items = () => screen.getAllByRole('listitem').filter(li => li.className.includes('qr-order-item'))
    expect(items()[0].textContent).toContain('Second')
    fireEvent.click(screen.getByRole('button', { name: 'Move step 2 up' }))
    expect(items()[0].textContent).toContain('First')
  })

  it('matches a pair with buttons only', () => {
    mount([MATCH])
    const card = screen.getByRole('button', { name: /zero/i })
    fireEvent.click(card)
    expect(card.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: /place zero on always 0/i }))
    expect(screen.getByRole('button', { name: /remove zero from always 0/i })).toBeTruthy()
  })

  it('offers Submit on an earlier question once every question is answered', () => {
    const second = { ...MCQ, id: 'm2' }
    mount([MCQ, second])
    expect(screen.queryByRole('button', { name: /submit 2 answers/i })).toBeNull()
    fireEvent.click(screen.getAllByRole('radio')[0])
    fireEvent.click(screen.getByRole('button', { name: /next/i }))
    fireEvent.click(screen.getAllByRole('radio')[0])
    fireEvent.click(screen.getByRole('button', { name: /previous/i }))
    expect(screen.getByRole('button', { name: /submit 2 answers/i }).disabled).toBe(false)
  })

  it('leads a pass to the next step, with Try again secondary', async () => {
    mount([MCQ], { nextHref: '/certificate', nextLabel: 'See your certificate' })
    fireEvent.click(screen.getAllByRole('radio')[0])
    fireEvent.click(screen.getByRole('button', { name: /submit 1 answers/i }))
    const next = await screen.findByRole('link', { name: /see your certificate/i })
    expect(next.className).toContain('btn-primary')
    expect(screen.getByRole('button', { name: /try again/i }).className).toContain('btn-secondary')
    expect(screen.queryByText(/kept on your record/i)).toBeNull()
  })
})
