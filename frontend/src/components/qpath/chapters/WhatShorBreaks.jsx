import { Link } from 'react-router-dom'
import { factorsFromOrder, gcd, modpow, multiplicativeOrder } from '../../../lib/quantum/shor'
import Choice from '../player/Choice'
import { BaseTable, Divisors, MachineLadder, OrbitStrip, PeakReader } from './WhatShorBreaksWidgets'

// Q-Path, the cryptography track, chapter 4: what Shor breaks. For a reader
// who has met the rhythm finder in chapter 16. The arc: the locks on the web
// (RSA) rest on one fact, that multiplying two primes is easy and splitting
// the product is hard; for 15 the reader splits it by hand; the powers of a
// number, kept as remainders, repeat with a period; a quantum computer
// reads that period off a few peaks after the Fourier step; the period
// hands over the factors through one gcd, though some numbers fail and the
// algorithm just tries another; RSA and elliptic curves fall, AES and
// hashes only lose half their strength; and the machine it needs is far
// bigger than any that exists, which is why data harvested now is the worry.
//
// The maths is lib/quantum/shor.js, a real period-finding statevector.

const N = 15
const A = 7
const R = multiplicativeOrder(A, N)
const HALF = modpow(A, R / 2, N)

export const STEPS = [
  {
    id: 'divisors',
    title: 'A lock made of two primes',
    body: (
      <p>
        The lock on most web traffic, RSA, is built from two large primes multiplied together. Anyone may see the
        product; only someone who can split it back into the two primes can open the lock. Split a small one by
        hand.
      </p>
    ),
    task: 'Find both factors of 15',
    render: ({ complete }) => <Divisors complete={complete} />,
    after: (
      <p>
        For 15 it takes a few tries. For a product with 617 digits, the size RSA uses, trying divisors would outlast
        the universe, and the best known classical method is still far too slow. That gap is the lock.
      </p>
    ),
  },
  {
    id: 'orbit',
    title: 'A list that repeats',
    body: (
      <p>
        Here is the trick a quantum computer uses. Pick a number, keep multiplying by it, and keep only the
        remainder after dividing by 15. The list always comes back to 1 and then repeats. The number of steps
        before it repeats is its <b>period</b>.
      </p>
    ),
    task: 'Find the period of 7',
    render: ({ complete }) => <OrbitStrip complete={complete} />,
    after: (
      <p>
        For 15 you can walk the list. For a 617-digit number the list is too long to walk, and finding its period
        is as hard as splitting the number. That is the job handed to the quantum computer.
      </p>
    ),
  },
  {
    id: 'peaks',
    title: 'The machine reads the rhythm',
    body: (
      <p>
        <Link to="/explore/finding-a-rhythm">Chapter 16</Link> showed how: put every step number in superposition,
        compute the list on all of them at once, and apply the Fourier step. The chances pile up on readings
        spaced evenly, and the spacing gives the period. Here it is for 7, with four counting qubits.
      </p>
    ),
    task: 'Measure, then read the spacing',
    render: ({ complete }) => <PeakReader complete={complete} />,
    after: (
      <p>
        Every reading lands on 0, 4, 8 or 12, so the spacing is 4, and 16 readings divided by 4 gives a period of
        4. Ten runs were plenty; for real sizes a handful of runs and a little classical arithmetic do the same.
      </p>
    ),
  },
  {
    id: 'gcd',
    title: 'From the period to the factors',
    body: (
      <p>
        The period is even, so go halfway: 7 multiplied by itself {R / 2} times leaves remainder {HALF}. The factors
        of 15 hide next to that number.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question={`Halfway along the list for 7 is ${HALF}. Which pair shares a factor with 15 each?`}
        options={[`${HALF} and ${HALF * 2}`, `${HALF - 1} and ${HALF + 1}`, `${HALF} and 15`]}
        answer={1}
        hint={`${HALF} squared leaves remainder 1, so (${HALF} − 1) × (${HALF} + 1) is a multiple of 15. Look one either side of ${HALF}.`}
        why={`${HALF - 1} shares the factor ${gcd(HALF - 1, N)} with 15, and ${HALF + 1} shares the factor ${gcd(HALF + 1, N)}. The greatest common divisor is a fast, ancient calculation, so once the period is known the factors cost nothing: ${factorsFromOrder(N, A, R).factors.join(' × ')} = 15.`}
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'bases',
    title: 'Sometimes it misses',
    body: (
      <p>
        The trick does not work for every starting number. Try 7, try 14, and try at least two more. When it
        misses, the algorithm just picks another number and runs again.
      </p>
    ),
    task: 'Try 7, 14 and two more',
    render: ({ complete }) => <BaseTable complete={complete} />,
    after: (
      <p>
        14 fails: its halfway value is 14, which is 15 minus 1, and one either side of it gives only 13 and 15,
        no new factor. Most starting numbers work, so a few tries are enough.
      </p>
    ),
  },
  {
    id: 'falls',
    title: 'Which locks fall',
    body: (
      <p>
        RSA rests on splitting numbers. The other common public lock, elliptic-curve cryptography, rests on a
        problem with the same kind of hidden period. The locks that scramble the data itself, such as AES, and
        hash functions have no period to find.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="A large quantum computer arrives. What happens to today's locks?"
        options={[
          'All of them fall',
          'RSA and elliptic curves fall; AES and hashes only lose about half their strength',
          'None of them fall, because the machine is too noisy',
        ]}
        answer={1}
        hint="Which of them hide a period? For the others, the best quantum tool is the search speed-up of chapter 15."
        why="Shor's algorithm breaks RSA and elliptic curves outright. For AES and hashes the best known attack is Grover's search, a square-root speed-up, so a 256-bit key keeps about 128 bits of strength, which is still plenty."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'ladder',
    title: 'How big a machine',
    body: (
      <p>
        A machine that breaks a 2048-bit RSA key must be large and must correct its own errors. Compare the
        estimates with what has been built. The scale is logarithmic: each step is ten times the last.
      </p>
    ),
    task: 'Reveal all four',
    render: ({ complete }) => <MachineLadder complete={complete} />,
    after: (
      <p>
        The estimate fell twentyfold in four years, and today's chips are still about a thousand times too small.
        Nobody has factored anything with Shor's algorithm that a pencil could not.
      </p>
    ),
  },
  {
    id: 'harvest',
    title: 'Why worry now',
    body: <p>No machine can break RSA today, and perhaps none will for a decade or more.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Why are governments and banks replacing RSA already?"
        options={[
          'RSA is already broken',
          'Messages recorded today can be stored and opened later, once the machine exists',
          'Quantum computers are cheaper than ordinary ones',
        ]}
        answer={1}
        hint="A secret that must stay secret for twenty years has to survive any machine built in those twenty years."
        why="It is called harvest now, decrypt later. Anyone can record encrypted traffic today and wait. Data that must stay secret for longer than the machine takes to arrive needs a new lock now, and chapter 5 is about those locks."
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
            <b>Factoring is finding a period.</b> The powers of a number, kept as remainders, repeat, and the
            period gives the factors through one gcd.
          </li>
          <li>
            <b>The quantum part is only the period.</b> The Fourier step turns the repeating list into evenly
            spaced peaks; everything else is ordinary arithmetic.
          </li>
          <li>
            <b>RSA and elliptic curves fall, AES and hashes bend.</b> The machine needed is around a million good
            qubits, far beyond today, but recorded data is already at risk.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: this is Shor's algorithm (1994). The 2001 demonstration factored 15 on a 7-qubit NMR
          machine using a circuit that assumed part of the answer. The estimates are Gidney and Ekerå (2021),
          20 million noisy qubits for about 8 hours, and Gidney (2025), under a million noisy qubits for under a
          week, both assuming error rates of about one in a thousand.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You know what Shor breaks.',
  text: 'A repeating list hides the factors of a number, a quantum computer reads its period off evenly spaced peaks, and one gcd finishes the job. RSA and elliptic curves fall; the machine is still far off; recorded secrets are already at risk. Chapter 5 builds the locks meant to survive it.',
}
