import { TRACKS, PRELUDE_LESSONS } from './lessons.js'
import { isLessonFree } from './access.js'

/**
 * Where the reader is in the curriculum.
 *
 * The learning page listed 26 lessons and answered no version of "what do I
 * open next": progress existed only as four small counts, one per level, and
 * a returning reader had to remember which of 26 titles they had stopped at.
 * These two functions are the answer, and they are here rather than in
 * lessons.js because they need the access table, which imports the roster —
 * putting them there would close an import cycle.
 *
 * "Reachable" is what the reader can actually open: everything when signed
 * in, the free head of each track when not. A signed-out reader who has read
 * all three free beginner lessons is *finished* with what they can reach, and
 * the honest next step is the sign-in page, not the fourth lesson behind it.
 */

/** Every lesson the reader can open, in curriculum order, level tagged. */
export function reachableLessons({ signedIn, canOpen }) {
  // `canOpen` is the paywall's answer for a signed-in reader (0017); without
  // one, signed in means everything, as it did before the paid tier.
  const opens = canOpen ?? ((id) => signedIn || isLessonFree(id))
  return TRACKS.flatMap((track) =>
    track.lessons
      .filter((lesson) => opens(lesson.id))
      .map((lesson) => ({ ...lesson, track }))
  )
}

/**
 * Overall progress and the single lesson to resume on.
 *
 * `next` is the first reachable lesson not yet completed, which is "start" on
 * a fresh account and "continue" after that; the caller tells the two apart
 * from `done`. It is null once everything reachable is read — `lockedAhead`
 * then says whether that is the whole course or only the free tier. The
 * toolkit (PRELUDE_LESSONS) counts towards done and reachable but is never
 * `next`: it is read on demand, and a reader who skipped it is not behind.
 */
export function curriculumProgress(completed, { signedIn, canOpen }) {
  const reachable = reachableLessons({ signedIn, canOpen })
  const total = TRACKS.reduce((n, t) => n + t.lessons.length, 0)
  return {
    done: reachable.filter((l) => completed.has(l.id)).length,
    reachable: reachable.length,
    total,
    lockedAhead: total - reachable.length,
    next: reachable.find((l) => !completed.has(l.id) && !PRELUDE_LESSONS.has(l.id)) ?? null,
  }
}
