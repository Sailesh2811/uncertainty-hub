/**
 * Q-Path: the whole course drawn as one chain.
 *
 * /learn answers "what is in this course" with a grid of subject cards, which
 * is the right shape for browsing and the wrong shape for the question most
 * readers actually arrive with: *where am I, and what is the next thing I
 * do*. A grid has no before and after, so that answer had to be recomputed by
 * the reader on every visit.
 *
 * Q-Path is the missing spine. One chain, top to bottom, with every piece of
 * the course on it in the order it is meant to be met. A checkpoint is a
 * course from lib/courses.js; its nodes are that course's lessons, the 3D
 * labs that open the same hardware, the practice tests and challenges that
 * check it, and the capstone project that spends it.
 *
 * Three rules hold this file together.
 *
 *  - **It derives, it does not duplicate.** Every label, blurb, href and
 *    count below is read from a roster that already exists and is already
 *    tested: courses.js, lessons.js, learningPath.js, lessonMeta.js,
 *    chapterPages.js, assessment/testIndex.js, assessment/challenges.js
 *    and hardwareLabs.js. Adding a ninth course to courses.js puts a ninth
 *    checkpoint on the path with no edit here. The only new data is the three
 *    placement tables, which say which checkpoint an assessment or a lab
 *    belongs to, and qpath.test.js holds each one to its roster so a new
 *    test cannot go unplaced.
 *
 *  - **Node order inside a checkpoint is the learning progression**, not the
 *    order the rosters happen to be written in: read the lessons, explore the
 *    model, practise against a check, then build the capstone. KIND_ORDER is
 *    that sentence as data.
 *
 *  - **Nothing here knows what the reader has done.** The chain is the same
 *    for everyone, and `pathState()` is the one function that folds progress
 *    on to it, so the shape of the course and the state of one account stay
 *    separable and the chain can be tested without a session.
 */

import { COURSES, courseLessons, courseSpan } from './courses.js'
import { LEVELS, LESSON_BLURBS } from './learningPath.js'
import { READING_MINUTES } from './lessonMeta.js'
import { TEST_INDEX } from './assessment/testIndex.js'
import { CHALLENGE_KINDS } from './assessment/challenges.js'
import { HARDWARE_LABS } from './hardwareLabs.js'
import { chapterPagesFor } from '../components/chapters/chapterPages.js'

/**
 * Which practice tests close each checkpoint, in the order they are met.
 *
 * A test spans a topic rather than one lesson (see assessment/tests.js), and
 * a topic is what a course is, so the map is nearly one to one. Foundations
 * takes three because its five lessons carry three separate topics, and
 * Information takes none, because no test covers density matrices yet. That
 * gap is left visible on the path rather than papered over: a checkpoint with
 * no check says so.
 *
 * The lists are ordered rather than derived from the test roster, because
 * that roster is written in the order the tests were authored and the path
 * needs the order they are *learnt* in: a reader meets gates before
 * superposition before entanglement, whatever order the file happens to be
 * in. qpath.test.js holds the flattened lists to the roster, so a test added
 * without a place on the path fails the suite.
 */
export const TEST_PLACEMENT = {
  foundations: ['gates-circuits-basics', 'superposition-basics', 'entanglement-basics'],
  protocols: ['protocols-basics'],
  search: ['oracles-search-basics'],
  fourier: ['fourier-phase-basics'],
  applied: ['variational-basics'],
  faulttolerance: ['error-correction-basics'],
  hardware: ['hardware-basics'],
  information: [],
}

/** Which challenges close each checkpoint, keyed `<kind>:<id>`, in order. */
export const CHALLENGE_PLACEMENT = {
  foundations: ['circuit:bell', 'code:entangled-correlation'],
  hardware: ['hardware:build-a-qpu-stack', 'hardware:design-a-transmon-qubit'],
}

/** Which 3D labs sit in each checkpoint. All three open the same course. */
export const LAB_PLACEMENT = {
  hardware: ['superconducting', 'trapped-ion', 'neutral-atom'],
}

/**
 * The order kinds appear in within a checkpoint, which is the progression in
 * the design skill's learning patterns: understand, explore, practice, build.
 */
export const KIND_ORDER = ['lesson', 'lab', 'test', 'challenge', 'project']

/** What each kind is called where the path has to name one. */
export const KIND_NAMES = {
  lesson: 'Lesson',
  lab: '3D lab',
  test: 'Practice test',
  challenge: 'Challenge',
  project: 'Capstone project',
}

const CHALLENGE_KIND_WORDS = { circuit: 'Circuit', code: 'Code', hardware: 'Hardware' }

const DOT = '·'
const join = (parts) => parts.filter(Boolean).join(` ${DOT} `)

/** "Level 2", or "Level 2 to 4" for a checkpoint that climbs. */
function spanLabel(course) {
  const parts = courseSpan(course).map((key) => LEVELS[key].part)
  if (parts.length === 0) return ''
  const low = Math.min(...parts)
  const high = Math.max(...parts)
  return low === high ? `Level ${low}` : `Level ${low} to ${high}`
}

function lessonNode(lesson) {
  const pages = chapterPagesFor(lesson.id)
  const reading = pages ? pages.filter((p) => !p.practice).length : 0
  const minutes = READING_MINUTES[lesson.id]
  return {
    kind: 'lesson',
    id: `lesson:${lesson.id}`,
    key: lesson.id,
    label: lesson.label,
    blurb: LESSON_BLURBS[lesson.id] ?? '',
    href: `${lesson.track.linkPrefix}${lesson.id}${lesson.track.suffix || ''}`,
    level: lesson.level,
    meta: join([
      lesson.level ? `Level ${LEVELS[lesson.level].part}` : null,
      reading ? `${reading} ${reading === 1 ? 'page' : 'pages'}` : null,
      minutes ? `about ${minutes} min` : null,
    ]),
  }
}

function labNode(lab) {
  return {
    kind: 'lab',
    id: `lab:${lab.key}`,
    key: lab.key,
    label: `${lab.name} lab`,
    blurb: lab.summary,
    href: `/labs/${lab.key}`,
    // A lab records nothing, so it can never be ticked off. It sits on the
    // chain as somewhere to go, and it never blocks the node after it.
    optional: true,
    meta: join(['3D model', lab.scale]),
  }
}

function testNode(test) {
  const n = test.questionCount
  return {
    kind: 'test',
    id: `test:${test.id}`,
    key: test.id,
    label: test.title,
    blurb: test.summary,
    href: `/assessment/test/${test.id}`,
    meta: join(['Practice test', `${n} question${n === 1 ? '' : 's'}`]),
  }
}

function challengeNode(challenge) {
  const key = `${challenge.kind}:${challenge.id}`
  return {
    kind: 'challenge',
    id: `challenge:${key}`,
    key,
    challengeKind: challenge.kind,
    label: challenge.name,
    blurb: challenge.brief,
    href: `/assessment/challenge/${challenge.kind}/${challenge.id}`,
    meta: join([
      `${CHALLENGE_KIND_WORDS[challenge.kind] ?? 'Practice'} challenge`,
      challenge.level,
    ]),
  }
}

function projectNode(course) {
  return {
    kind: 'project',
    id: `project:${course.capstone}`,
    key: course.capstone,
    // Every capstone is called the same thing on purpose: the sentence under
    // it is what tells them apart, and that sentence is already written in
    // courses.js. The link wraps both, so the accessible names stay distinct.
    label: 'Capstone project',
    blurb: course.capstoneTitle,
    href: `/projects/${course.capstone}`,
    meta: join(['Build it', 'Guided code track']),
  }
}

const ALL_CHALLENGES = [
  ...CHALLENGE_KINDS.circuit,
  ...CHALLENGE_KINDS.code,
  ...CHALLENGE_KINDS.hardware,
]

// A placement list names things by id; these turn one into the roster entry
// it names. An id with no entry is dropped here and caught by qpath.test.js,
// which is the right order of events: the suite fails, the path does not
// render a node pointing at nothing.
const pick = (list, roster, keyOf) =>
  (list ?? []).map((id) => roster.find((item) => keyOf(item) === id)).filter(Boolean)

/** Every node of one checkpoint, in progression order. */
function nodesFor(course) {
  const byKind = {
    lesson: courseLessons(course).map(lessonNode),
    lab: pick(LAB_PLACEMENT[course.key], HARDWARE_LABS, (l) => l.key).map(labNode),
    test: pick(TEST_PLACEMENT[course.key], TEST_INDEX, (t) => t.id).map(testNode),
    challenge: pick(
      CHALLENGE_PLACEMENT[course.key], ALL_CHALLENGES, (c) => `${c.kind}:${c.id}`,
    ).map(challengeNode),
    project: course.capstone ? [projectNode(course)] : [],
  }
  return KIND_ORDER.flatMap((kind) => byKind[kind])
}

/**
 * The chain: one checkpoint per course, in course order, each carrying its
 * nodes and each node its running index, so a node's global position on the
 * path is a lookup rather than a search.
 */
export const CHECKPOINTS = (() => {
  let offset = 0
  return COURSES.map((course) => {
    const nodes = nodesFor(course).map((node, i) => ({ ...node, index: offset + i }))
    offset += nodes.length
    const minutes = nodes
      .filter((n) => n.kind === 'lesson')
      .reduce((sum, n) => sum + (READING_MINUTES[n.key] || 0), 0)
    return {
      key: course.key,
      number: course.number,
      title: course.title,
      short: course.short,
      subtitle: course.subtitle,
      intro: course.intro,
      needs: course.needs,
      after: course.after,
      span: spanLabel(course),
      lessonCount: course.lessons.length,
      minutes,
      certificateHref: `/certificate/${course.key}`,
      nodes,
    }
  })
})()

/** Every node on the path, flat, in chain order. */
export const PATH_NODES = CHECKPOINTS.flatMap((c) => c.nodes)

/** How long the path is, and how much of it can actually be finished. */
export const PATH_LENGTH = PATH_NODES.length
export const REQUIRED_LENGTH = PATH_NODES.filter((n) => !n.optional).length

/**
 * Has this reader finished this node?
 *
 * Each kind has its own record and its own word for finished, and they are
 * deliberately not flattened: a lesson is *completed*, a test or a challenge
 * is *passed*, a project is *completed*, and a lab records nothing at all.
 * `records` is whatever the page managed to read, and a kind whose record is
 * missing answers false, which draws the node as unfinished rather than
 * inventing a pass.
 */
export function isNodeDone(node, records) {
  const { completed, tests, challenges, projects } = records
  switch (node.kind) {
    case 'lesson': return Boolean(completed?.has(node.key))
    case 'test': return Boolean(tests?.[node.key]?.passed)
    case 'challenge': return Boolean(challenges?.[node.key]?.passed)
    case 'project': return projects?.[node.key]?.status === 'completed'
    default: return false
  }
}

/**
 * The path with one account's progress folded on to it.
 *
 * `current` is the first node that is neither optional nor finished, and it
 * is the one thing the page bills. Everything before it is behind the reader
 * and everything after it is ahead. Ahead is drawn dimmed and is still a
 * link: the path is a map of the course, and the only thing that actually
 * refuses is the paywall, which `opens` reports separately.
 *
 *   done     finished, struck through
 *   current  the one node billed as the next action
 *   open     reached but not finished, and not the next thing: an optional
 *            lab, or a check the reader walked past
 *   ahead    further down the chain than the reader has reached
 *   locked   the plan does not open it, so the node offers the unlock
 *
 * `opens` is lib/entitlements.js's answer and may be null while the plan is
 * loading or after a failed read. Null is not locked: the route is what
 * refuses, and a padlock that vanishes a second later on a Pro account is the
 * worse flash. That is the rule useResume.js already follows.
 */
export function pathState(records, opens) {
  const done = new Set()
  for (const node of PATH_NODES) if (isNodeDone(node, records)) done.add(node.id)

  const currentNode = PATH_NODES.find((n) => !n.optional && !done.has(n.id)) ?? null
  const currentIndex = currentNode ? currentNode.index : PATH_LENGTH

  const state = {}
  for (const node of PATH_NODES) {
    if (opens && opens(node) === false) state[node.id] = 'locked'
    else if (done.has(node.id)) state[node.id] = 'done'
    else if (node.index === currentIndex) state[node.id] = 'current'
    else if (node.index < currentIndex) state[node.id] = 'open'
    else state[node.id] = 'ahead'
  }

  return {
    state,
    done,
    current: currentNode,
    doneCount: done.size,
    required: REQUIRED_LENGTH,
    checkpoint: currentNode
      ? CHECKPOINTS.find((c) => c.nodes.some((n) => n.id === currentNode.id)) ?? null
      : null,
  }
}

/** One checkpoint's counts, for its header line and its progress rule. */
export function checkpointProgress(checkpoint, done) {
  const required = checkpoint.nodes.filter((n) => !n.optional)
  const finished = required.filter((n) => done.has(n.id)).length
  return {
    done: finished,
    total: required.length,
    complete: required.length > 0 && finished === required.length,
    fraction: required.length ? finished / required.length : 0,
  }
}
