// Pure grading, one function per question/challenge type. No JSX, no network
// calls — same split as lib/quantum/challenges.js keeps between data/scoring
// and the panel that renders it.
//
// `answer` is whatever the type-specific renderer in questions/ stores for a
// question: an option id for mcq, a circuit object for circuit, a
// { code, hasRun, correct } record for code, a placement map for hardware.

import { emptyCircuit } from '../../lib/quantum/circuitModel.js'
import { scoreChallenge, PASS_FIDELITY } from '../../lib/quantum/challenges.js'
import { scoreHardwareStack } from '../../lib/assessment/hardwareChallenges.js'
import { gradeExplain } from '../../lib/assessment/explainGrading.js'

/** `{ answered, correct, detail }` for one item, given its current answer. */
export function gradeItem(item, answer) {
  switch (item.type) {
    case 'mcq':
      return {
        answered: answer !== undefined,
        correct: answer !== undefined && answer === item.correctOptionId,
        detail: null,
      }

    case 'circuit': {
      const circuit = answer || emptyCircuit(item.numQubits)
      const hasGates = circuit.gates?.length > 0
      const result = scoreChallenge(circuit, { numQubits: item.numQubits, target: item.target, par: item.par })
      return { answered: hasGates, correct: result.passed, detail: result }
    }

    case 'code':
      return {
        answered: Boolean(answer?.hasRun),
        correct: Boolean(answer?.correct),
        detail: answer || null,
      }

    case 'hardware': {
      const placements = answer || {}
      const result = scoreHardwareStack(placements, { slots: item.slots })
      return { answered: Object.keys(placements).length > 0, correct: result.passed, detail: result }
    }

    // Free-text: graded on concept coverage rather than an exact match. See
    // lib/assessment/explainGrading.js for why.
    case 'explain': {
      const result = gradeExplain(item, answer)
      return { answered: result.answered, correct: result.passed, detail: result }
    }

    // Puzzle: steps arranged into a sequence. `answer` is the array of step
    // ids in the order the student left them; correct only if it matches
    // `item.correctOrder` exactly, position for position.
    case 'order': {
      const correctOrder = item.correctOrder || []
      const given = Array.isArray(answer) ? answer : []
      const answered = given.length === correctOrder.length
      const correct = answered && given.every((id, i) => id === correctOrder[i])
      return { answered, correct, detail: null }
    }

    // Puzzle: drag each left-hand item onto the right-hand target it
    // matches. `answer` is a { leftId: rightId } map; correct only when
    // every left item named in `item.correctMap` is placed on its match.
    case 'match': {
      const correctMap = item.correctMap || {}
      const leftIds = (item.left || []).map(l => l.id)
      const given = answer && typeof answer === 'object' ? answer : {}
      const answered = leftIds.length > 0 && leftIds.every(id => given[id] !== undefined)
      const correct = answered && leftIds.every(id => given[id] === correctMap[id])
      return { answered, correct, detail: null }
    }

    // Problem statement: a single computed value, checked to within
    // `item.tolerance` so a student is not marked wrong for a rounding
    // difference the question did not ask them to avoid.
    case 'numeric': {
      const parsed = typeof answer === 'string' ? Number(answer) : answer
      const answered = answer !== undefined && answer !== null && answer !== '' && !Number.isNaN(parsed)
      const tolerance = item.tolerance ?? 0.01
      const correct = answered && Math.abs(parsed - item.expectedAnswer) <= tolerance
      return { answered, correct, detail: null }
    }

    default:
      return { answered: false, correct: false, detail: null }
  }
}

/** Score every item and roll it up into one test result. */
export function gradeTest(items, answers) {
  const grades = items.map(item => gradeItem(item, answers[item.id]))
  const score = grades.filter(g => g.correct).length
  const total = items.length
  return { grades, score, total, passed: total > 0 && score / total >= 0.7 }
}

/**
 * Score a single challenge item into a 0..1 fraction the database can store,
 * whatever its native scoring shape.
 */
export function gradeChallenge(item, answer) {
  const grade = gradeItem(item, answer)
  if (item.type === 'circuit') {
    const fidelity = grade.detail?.fidelity ?? 0
    return { score: Math.max(0, Math.min(1, fidelity)), passed: fidelity >= PASS_FIDELITY }
  }
  if (item.type === 'hardware') {
    return { score: grade.detail?.score ?? 0, passed: grade.correct }
  }
  // code: pass/fail only, same as a knowledge check with one question.
  return { score: grade.correct ? 1 : 0, passed: grade.correct }
}
