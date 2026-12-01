import { Link } from 'react-router-dom'
import { COURSES } from '../../../lib/courses'
import { BAD, GOOD, TARGET, closest, det, dist, norm, roundOff, sieveBits } from '../../../lib/qpathLattice'
import Choice from '../player/Choice'
import { ClosestPick, LatticeWalk, MatchStandards, RoundOff, SieveWork } from './LocksBuiltForAfterWidgets'

// Q-Path, the cryptography track, chapter 5: locks built for after. The last
// chapter of the track, for a reader who has seen what Shor breaks. The arc:
// a lattice is every point reached by whole steps along two arrows; finding
// the lattice point nearest a given point is easy by eye in two dimensions;
// the same lattice can be drawn with two long, nearly parallel arrows; the
// round-off method lands on the right point with the short arrows and far
// off with the long ones; so the short arrows are a secret key and the long
// ones are public; in hundreds of dimensions the best attacks, quantum ones
// included, cost far too much; nothing proves it, but the evidence is of the
// kind RSA had; and in 2024 the new standards were published.
//
// The maths is lib/qpathLattice.js.

const CRYPTO = COURSES.find((c) => c.key === 'crypto')
const NEAREST = closest(GOOD, TARGET)
const GOOD_RO = roundOff(GOOD, TARGET)
const BAD_RO = roundOff(BAD, TARGET)
const fmt = ([x, y]) => `(${x}, ${y})`
const r1 = (v) => Math.round(v * 10) / 10

export const STEPS = [
  {
    id: 'walk-good',
    title: 'A lattice',
    body: (
      <p>
        Take two arrows. Every point you can reach by whole steps along them, forwards or backwards, is a{' '}
        <b>lattice</b> point. Reach the point {fmt(NEAREST.point)} using the arrows {fmt(GOOD[0])} and{' '}
        {fmt(GOOD[1])}.
      </p>
    ),
    task: `Walk to ${fmt(NEAREST.point)}`,
    render: ({ complete }) => <LatticeWalk complete={complete} basis={GOOD} />,
    after: (
      <p>
        Two steps along each arrow. With short arrows at nearly a right angle, it is easy to see how to get
        anywhere: the lattice looks like a slightly turned grid.
      </p>
    ),
  },
  {
    id: 'closest',
    title: 'The nearest point',
    body: (
      <p>
        Now a point that is not on the lattice, marked with a ring at {fmt(TARGET)}. The puzzle that the new locks
        rest on is this one: which lattice point is nearest to it?
      </p>
    ),
    task: 'Tap the nearest lattice point',
    render: ({ complete }) => <ClosestPick complete={complete} />,
    after: (
      <p>
        {fmt(NEAREST.point)}, just {NEAREST.dist} away. In two dimensions your eye does this at once. The lock makes
        the same puzzle in hundreds of dimensions, where there is nothing to look at.
      </p>
    ),
  },
  {
    id: 'walk-bad',
    title: 'The same lattice, other arrows',
    body: (
      <p>
        The arrows {fmt(BAD[0])} and {fmt(BAD[1])} are long and point almost the same way. They reach exactly the
        same lattice points. Find {fmt(NEAREST.point)} with them.
      </p>
    ),
    task: `Walk to ${fmt(NEAREST.point)} with the long arrows`,
    render: ({ complete }) => <LatticeWalk complete={complete} basis={BAD} />,
    after: (
      <p>
        Two steps backwards along one and two forwards along the other: a long trip out and back to a point near
        the start. Both pairs of arrows enclose the same area, {det(GOOD)}, which is why they make the same lattice.
      </p>
    ),
  },
  {
    id: 'round-off',
    title: 'Rounding off',
    body: (
      <p>
        A quick way to find the nearest point: write the target as some amount of each arrow, round each amount to
        a whole number, and step there. Try it with both pairs of arrows.
      </p>
    ),
    task: 'Round off with both pairs',
    render: ({ complete }) => <RoundOff complete={complete} />,
    after: (
      <p>
        The short arrows land on {fmt(GOOD_RO.point)}, the right answer. The long ones land on {fmt(BAD_RO.point)},{' '}
        {r1(dist(BAD_RO.point, TARGET))} away: rounding a little along a long arrow throws you a long way off.
      </p>
    ),
  },
  {
    id: 'secret',
    title: 'Which arrows are the key',
    body: <p>Put the two facts together: same lattice, but only one pair of arrows makes the puzzle easy.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="A lattice lock publishes one pair of arrows and keeps the other secret. Which pair is the secret key?"
        options={[
          `The long ones, ${fmt(BAD[0])} and ${fmt(BAD[1])}`,
          `The short ones, ${fmt(GOOD[0])} and ${fmt(GOOD[1])}`,
          'Either, it makes no difference',
        ]}
        answer={1}
        hint="Whoever holds the key must be able to solve the nearest-point puzzle quickly. Which pair rounded off correctly?"
        why={`The owner keeps the short arrows (length ${r1(norm(GOOD[0]))}) and publishes long ones (lengths ${r1(norm(BAD[0]))} and ${r1(norm(BAD[1]))}). A message is hidden as a point slightly off the lattice; the owner rounds it off correctly, and everyone else, holding only long arrows, lands somewhere wrong.`}
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'work',
    title: 'Hundreds of dimensions',
    body: (
      <p>
        Real lattice locks use hundreds of dimensions. The best known attack, a sieve, costs about 2 to the power
        0.292 times the dimension in steps. A quantum computer helps a little: the power drops to about 0.265.
      </p>
    ),
    task: 'Slide to 500 dimensions or more',
    render: ({ complete }) => <SieveWork complete={complete} />,
    after: (
      <p>
        At 500 dimensions an ordinary computer needs about 2 to the {r1(sieveBits(500).classical)} steps and a
        quantum one about 2 to the {r1(sieveBits(500).quantum)}. Both are out of reach. The quantum saving shaves the
        power by a tenth; it does not collapse it the way Shor collapses factoring.
      </p>
    ),
  },
  {
    id: 'proven',
    title: 'How sure is anyone',
    body: <p>An honest question about any lock.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Is it proven that no quantum algorithm can solve the nearest-point puzzle quickly?"
        options={[
          'Yes, it is a theorem',
          'No. Decades of effort by mathematicians have failed to find a fast method, the same kind of evidence RSA once had',
          'No, and a fast quantum method is already known',
        ]}
        answer={1}
        hint="Was it ever proven that factoring is hard for ordinary computers?"
        why="No lock in everyday use is proven secure. Lattice problems have been studied since the 1980s, quantum attacks on them for over twenty years, and the best known ones still need about 2 to the 0.265 times the dimension. That is the evidence, and it is why a hash-based backup standard exists too."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'standards',
    title: 'The new standards',
    body: (
      <p>
        In August 2024 the US standards body NIST published three post-quantum standards, and the internet has
        started to use them. Match each one to its job.
      </p>
    ),
    task: 'Match all three',
    render: ({ complete }) => <MatchStandards complete={complete} />,
    after: (
      <p>
        ML-KEM agrees keys, ML-DSA signs, and SLH-DSA is a slower signature built only on hash functions, kept in
        reserve in case lattices ever fall.
      </p>
    ),
  },
  {
    id: 'recap',
    title: 'What you now know',
    body: null,
    free: true,
    task: '',
    render: () => (
      <div className="qpc-recap">
        <ol>
          <li>
            <b>A lattice lock hides a point near the lattice.</b> Finding the nearest lattice point is easy with
            short arrows and hard with long ones, so the short arrows are the key.
          </li>
          <li>
            <b>Quantum computers barely help.</b> The best known attacks cost about 2 to the 0.292n steps, or
            0.265n with a quantum computer: still far out of reach at hundreds of dimensions.
          </li>
          <li>
            <b>The replacements exist.</b> ML-KEM and ML-DSA (lattices) and SLH-DSA (hashes) were standardised in
            2024 to replace RSA and elliptic curves.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: rounding off is Babai's method, the puzzle is the closest vector problem, and real schemes
          rest on learning with errors (LWE) over module lattices. The standards are FIPS 203, 204 and 205. Quantum
          key distribution, chapters 1 to 3, is the other answer: security from physics rather than from hard
          puzzles. The course <Link to={`/learn?course=${CRYPTO.key}`}>{CRYPTO.short}</Link> takes both further.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You finished the cryptography track.',
  text: `Keys made from qubits that nobody can copy, eavesdroppers caught by the errors they leave, entangled pairs tested by a Bell score, the locks Shor breaks, and the lattice locks built to survive him. The ${CRYPTO.short} course takes all of it further, with the full protocols and their proofs.`,
}
