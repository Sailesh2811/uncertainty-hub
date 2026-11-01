import Choice from '../player/Choice'
import { AnyTurn, FewestTurns, FixedPoints, HalfTurns, MakeGate } from './RotationsNotFlipsWidgets'

// Q-Path chapter 8: rotations, not flips. For a reader who has done chapter
// 7. The arc: on the globe every gate is a turn about an axis, and a turn
// leaves the two ends of its axis alone. X is a half turn about the front
// axis (so it fixes |+> and |->, which chapter 2 saw as the 45 arrow). Z is
// a half turn about the pole axis (so it moves no odds). H is a half turn
// about an axis tilted halfway between the two, which is why it swaps the
// poles with the front and back. A turn can be by any amount about any of
// the three axes; the dial of chapter 6 and the turn of chapter 2 are two
// of the three families. Turns compose, so one gate can be built from
// others (H X H is Z), and a target is reached in a few turns.
//
// The maths is lib/qpathBloch.js and the figure is player/Globe.jsx.

const ZERO = <span className="qpc-ket">|0⟩</span>
const ONE = <span className="qpc-ket">|1⟩</span>
const PLUS = <span className="qpc-ket">|+⟩</span>
const MINUS = <span className="qpc-ket">|−⟩</span>
const PLUS_I = <span className="qpc-ket">|+i⟩</span>
const MINUS_I = <span className="qpc-ket">|−i⟩</span>

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'x-fixed',
    title: 'X is a half turn',
    body: (
      <p>
        In unit 1, X was a mirror. On the globe it is a half turn: the point swings round an axis through the
        globe and lands on the far side. A turn leaves the two ends of its axis exactly where they are. Press X
        from different points and find one it does not move.
      </p>
    ),
    task: 'Find a point X leaves where it is',
    render: ({ complete }) => <FixedPoints complete={complete} />,
    after: (
      <p>
        X turns the globe about the axis through {PLUS} and {MINUS}, the front and the back. Chapter 2 found X
        leaving the 45 degree arrow alone, and the 45 degree arrow is the front point. A mirror on the half circle
        was a turn seen edge on.
      </p>
    ),
  },
  {
    id: 'z-turn',
    title: 'Z is a half turn about the poles',
    body: (
      <p>
        Z turns the globe about the axis through the poles. Apply it from a few starting points: the sides of the
        equator, the front, a pole.
      </p>
    ),
    task: 'Apply Z from two different starting points',
    render: ({ complete }) => <HalfTurns complete={complete} gate={{ kind: 'Z' }} startAt="east" />,
    after: (
      <p>
        Front goes to back, east to west, and the poles stay put. Every point keeps its height, so Z changes no
        odds: that is the whole of chapter 2's mystery, seen from above. Z is the dial of chapter 6 turned by a
        half.
      </p>
    ),
  },
  {
    id: 'z-why',
    title: 'Why Z was invisible',
    body: <p>Say it in terms of the globe.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Why does Z change no measurement odds?"
        options={[
          'It is too small a turn to notice',
          'Its axis is the pole axis, so every point keeps its height, and the odds follow the height',
          'It only works on the equator',
        ]}
        answer={1}
        hint="Chapter 7: what do the odds depend on? Chapter 8: what does a turn about the pole axis keep fixed?"
        why="A turn about the pole axis slides every point round its own ring. The height never changes, and the height is all a measurement sees. S and T are smaller turns about the same axis, and they are invisible for the same reason."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'h-turn',
    title: 'H is a half turn about a tilted axis',
    body: (
      <p>
        H's axis is tilted halfway between the pole axis and the front axis. A half turn about it swaps the two:
        the north pole goes to the front and the front goes to the north pole. Apply H from both poles.
      </p>
    ),
    task: 'Apply H from the north pole and from the south pole',
    render: ({ complete }) => <HalfTurns complete={complete} gate={{ kind: 'H' }} wanted={['north', 'south']} startAt="north" labels={['north', 'south', 'front', 'back']} />,
    after: (
      <p>
        {ZERO} to {PLUS}, {ONE} to {MINUS}, exactly as chapter 2 found. The tilted axis also explains chapter 6:
        H swaps the pole axis for the front axis, so a dial setting, which is a position round the pole axis,
        becomes a height, which is odds.
      </p>
    ),
  },
  {
    id: 'any-turn',
    title: 'Turns by any amount',
    body: (
      <p>
        A gate can turn by any amount about any of the three axes. About the pole axis is the dial of chapter 6.
        About the side axis is the turn of chapter 2. About the front axis is new. Use them to land the point on
        {PLUS_I}, the east point.
      </p>
    ),
    task: 'Land the point on the east point of the equator',
    render: ({ complete }) => <AnyTurn complete={complete} />,
    after: (
      <p>
        One quarter turn about the front axis does it, in the right direction. Or a quarter turn about the side
        axis to the front, then a quarter turn of the dial. Two routes, as always on a globe.
      </p>
    ),
  },
  {
    id: 'double',
    title: 'Why the angles doubled',
    body: (
      <p>
        Chapter 2's turn by 30 degrees moved the arrow 30 degrees along the half circle. On the globe the same
        gate turns the point 60 degrees about the side axis.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="A turn about the side axis takes the north pole to the equator. How big is the turn?"
        options={['45 degrees', '90 degrees', '180 degrees']}
        answer={1}
        hint="North pole to equator is a quarter of the way round the globe."
        why="A quarter turn, 90 degrees. On the half circle the same gate was a turn of 45, which is why chapter 7 found every angle doubled: the half circle is a globe seen from the side with its angles halved."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'make-z',
    title: 'Turns compose',
    body: (
      <p>
        Chapter 2 found that H, Z, H does what X does. The reverse is true as well. Build Z from H and X only,
        and test your program on three points: a program that agrees with Z on all three agrees with it
        everywhere.
      </p>
    ),
    task: 'Make Z from H and X only',
    render: ({ complete }) => <MakeGate complete={complete} want={{ kind: 'Z' }} allowed={['H', 'X']} />,
    after: (
      <p>
        H, X, H. The first H tilts the globe so that the front axis stands where the pole axis was, X turns a half
        about it, and the second H tilts back. Any turn can be built this way from a few fixed ones, which is why
        a quantum computer needs only a small set of gates.
      </p>
    ),
  },
  {
    id: 'fewest',
    title: 'Puzzle: the fewest turns',
    body: (
      <p>
        Take the point from {ZERO} to {MINUS_I}, the west point, using X, Z, H and S. It can be done in three
        gates. Each one turns about a different axis.
      </p>
    ),
    task: 'Reach the west point in three gates or fewer',
    render: ({ complete }) => <FewestTurns complete={complete} within={3} />,
    after: (
      <p>
        H takes the pole to the front, S walks it a quarter turn round to the east, and Z a half turn more to the
        west. Or X to the south pole, H to the back, S round to the west. Three turns about three axes, either
        way.
      </p>
    ),
  },
  {
    id: 'surface',
    title: 'What a turn can never do',
    body: <p>Every gate you have met keeps the point on the surface of the globe.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Can a gate move the point to the inside of the globe?"
        options={['Yes, a small enough turn', 'No. A turn keeps every point on the surface, whatever its amount', 'Only H can']}
        answer={1}
        hint="Turn a globe in your hands. Does any city sink?"
        why="A turn keeps every point at the same distance from the centre. Only noise, which is not a turn, can pull the point inside, and the inside of the globe is what unit 5 is about."
        onCorrect={complete}
      />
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
            <b>Every gate is a turn of the globe.</b> X is a half turn about the front axis, Z about the pole
            axis, H about the axis halfway between. The two ends of the axis stay put.
          </li>
          <li>
            <b>Turns come in three families.</b> About the pole axis is the dial; about the side axis is unit 1's
            turn with its angle doubled; about the front axis is new.
          </li>
          <li>
            <b>Turns compose.</b> H X H is Z, and any target is a few turns away, so a small set of gates is
            enough.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: a gate on one qubit is a rotation of the Bloch sphere, and a rotation by 180 about an
          axis is called a Pauli gate when the axis is one of the three main ones. The mirror picture of unit 1
          was each turn seen edge on.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'Gates are turns of the globe.',
  text: 'Each one has an axis and an amount, keeps the two ends of its axis fixed, and leaves the point on the surface. Next, measuring is a question about an axis too, and the axis can be any you like.',
}
