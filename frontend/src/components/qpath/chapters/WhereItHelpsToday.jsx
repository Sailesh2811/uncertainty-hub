import { Link } from 'react-router-dom'
import { COURSES } from '../../../lib/courses'
import Choice from '../player/Choice'
import { Basket, GreedyVsAll, NoiseTax, Race, RestartWalk } from './WhereItHelpsTodayWidgets'

// Optimisation and finance, chapter 5: where it helps today. The last
// chapter of the track, and the honest one. The arc: on the square,
// listing all sixteen colourings beats QAOA outright; on large problems
// the working tools are classical heuristics. A four-asset portfolio shows
// a cheap heuristic (greedy) missing the best basket that checking all
// sixteen finds, which is where a better search would pay. A noise tax
// per two-qubit gate pulls QAOA's answers toward guessing, harder the
// deeper the circuit. No quantum optimisation advantage has been shown on
// a practical problem, and the step says so. The last figure is the
// cheapest fix of all for chapter 1's stuck walk: start again somewhere
// else. The recap points on to the Optimisation course on /learn.
//
// Every number comes from lib/quantum/qaoa.js, portfolio.js and
// adiabatic.js through lib/qpathOptimise.js, and the figures are in
// WhereItHelpsTodayWidgets.jsx.

const COURSE = COURSES.find((c) => c.key === 'optimisation')

export const STEPS = [
  {
    id: 'race',
    title: 'A race on the square',
    body: (
      <p>
        Chapter 4 solved the square with QAOA. An ordinary computer can also just score all sixteen colourings.
        Run both, and count how many times each one has to ask for a score.
      </p>
    ),
    task: 'Run both methods',
    render: ({ complete }) => <Race complete={complete} />,
    after: (
      <p>
        Listing asks 16 times and is certain. QAOA asks 77 times just to tune, then gets an answer about half the
        time. On a small problem listing wins, and nobody should be surprised.
      </p>
    ),
  },
  {
    id: 'heuristics',
    title: 'Big problems, today',
    body: (
      <p>
        A delivery firm's routes or a power grid's schedule can have ten thousand yes-or-no decisions. Listing is
        out, and today's quantum machines have a few hundred noisy qubits.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="A real problem with 10,000 decisions. What solves it in practice today?"
        options={[
          'A quantum computer running QAOA',
          'Listing every pattern on a supercomputer',
          'Classical heuristics: clever searches that find very good answers without a guarantee',
          'Nothing: problems that size are never solved',
        ]}
        answer={2}
        hint="2 to the 10,000 patterns rules out listing. Which tools run on ordinary computers today, at that size?"
        why="Simulated annealing, tabu search, branch and bound and their relatives solve problems with millions of decisions every day, usually within a few per cent of the best possible answer. That is the bar a quantum method has to clear."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'basket',
    title: 'A problem from finance',
    body: (
      <p>
        Pick two of four assets to hold: TECH, BANK, GOLD, BOND. The <b>score</b> is twice the basket's risk
        squared, minus its expected return, plus a penalty unless you hold exactly two. Lower is better.
      </p>
    ),
    task: 'Find the pair with the lowest score',
    render: ({ complete }) => <Basket complete={complete} />,
    after: (
      <p>
        TECH and GOLD, score −0.0804. TECH has the best return, and GOLD tends to move against it, which cuts the
        risk. Choosing a basket this way is called <b>portfolio optimisation</b>, and it is a score over
        patterns of bits like every problem in this track.
      </p>
    ),
  },
  {
    id: 'greedy',
    title: 'A quick method, and a miss',
    body: (
      <p>
        The obvious quick method is <b>greedy</b>: add the one asset that helps the score most, then the next.
        Run it, and run the slow, certain method of checking every basket.
      </p>
    ),
    task: 'Run both methods',
    render: ({ complete }) => <GreedyVsAll complete={complete} />,
    after: (
      <p>
        Greedy takes BANK and BOND, −0.0760; the best is TECH and GOLD, −0.0804. Greedy never considered TECH and
        GOLD together, because neither looked best on its own first. This gap between a quick answer and the best
        one is where any new method, quantum or not, has to earn its place.
      </p>
    ),
  },
  {
    id: 'noise-tax',
    title: 'The noise tax',
    body: (
      <p>
        Real two-qubit gates fail now and then, and a run with a failed gate gives a random answer. More rounds
        mean more gates. Turn up the failure rate and watch the average score of chapter 4's square.
      </p>
    ),
    task: 'Set the failure rate to 2 per cent',
    render: ({ complete }) => <NoiseTax complete={complete} />,
    after: (
      <p>
        At 2 per cent, one round averages 1.15 and two rounds 0.55, against 1.00 and 0.00 with perfect gates.
        At 5 per cent the lead of two rounds over one shrinks from 1.00 to 0.22. Depth helps only while the gates are good enough to
        pay for it.
      </p>
    ),
  },
  {
    id: 'no-advantage',
    title: 'So where does it help',
    body: <p>Put the race, the heuristics and the noise tax together.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="As of 2026, has a quantum computer beaten the best classical method on a practical optimisation problem?"
        options={[
          'Yes, routinely, for delivery routes and schedules',
          'Yes, for portfolios at banks',
          'No: no such advantage has been demonstrated, and claimed speed-ups have so far been matched by better classical methods',
        ]}
        answer={2}
        hint="Think of what each claim would have to beat: heuristics that handle millions of decisions on ordinary, error-free computers."
        why="It is an open research question. The fair test compares the time to reach an answer of equal quality, against the best classical method, not against listing. Annealers and QAOA are being tested that way, and none has yet won on a problem anyone needed solved."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'restart',
    title: 'The cheapest fix',
    body: (
      <p>
        Back to chapter 1's piles game. The downhill walk from 100 gets stuck at 101. One of the simplest
        classical tricks is to start again somewhere else and keep the best result.
      </p>
    ),
    task: 'Walk and restart until the score is 0',
    render: ({ complete }) => <RestartWalk complete={complete} />,
    after: (
      <p>
        A few restarts reach 011. Restarts, random uphill steps (simulated annealing) and memory of where you have
        been (tabu search) are the everyday tools, and they are what a quantum method is measured against.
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
            <b>Compare against the best classical method.</b> Not against listing, and at equal quality of answer.
          </li>
          <li>
            <b>Quick methods miss, and that gap is the opportunity.</b> Greedy missed the best basket that checking
            every one found.
          </li>
          <li>
            <b>Noise taxes every gate.</b> Deeper circuits help only while the gates are good enough, and no
            practical quantum advantage in optimisation has been shown yet.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the fair measure is time to solution at equal quality, against simulated annealing, tabu
          search, and exact branch and bound solvers. The portfolio score is a mean-variance objective written as a
          QUBO. The whole story, with the maths and the code, is the{' '}
          <Link to={`/learn?course=${COURSE.key}`}>{COURSE.short}</Link> course.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You know where it stands.',
  text: 'A problem is a landscape of scores. Qubits can hold every choice, a slow blend or two alternating turns can steer them to the lowest bar, and noise taxes every gate. Today the best classical heuristics still win on real problems, and the fair race is time to an answer of equal quality.',
}
