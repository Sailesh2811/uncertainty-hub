import { Link } from 'react-router-dom'
import MathText from '../MathText.jsx'
import SectionRail from '../SectionRail.jsx'
import LessonLink from '../LessonLink.jsx'
import {
  ChapterRoot,
  ChapterPageOpen,
  ChapterCover,
  Part,
  Prose,
  Figure,
  RealWorld,
  Trap,
  Takeaway,
  Worked,
  SelfCheck,
  ChapterExit,
  Split,
  Rail,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import DistGuess from './figures/DistGuess.jsx'
import DistLargestGap from './figures/DistLargestGap.jsx'
import DistFidelity from './figures/DistFidelity.jsx'
import DistBounds from './figures/DistBounds.jsx'
import DistContract from './figures/DistContract.jsx'
import DistCopies from './figures/DistCopies.jsx'
import DistGateFidelity from './figures/DistGateFidelity.jsx'
import './chapters.css'

/**
 * Telling states apart, in QTM 04 Classical and Quantum Information Theory,
 * after the channels chapter and before quantum_entropy, which uses its
 * best guess (Helstrom) for the accessible information.
 *
 * Fidelity has been used as a number in teleportation, error correction and
 * networking without a definition, and the channels chapter scored a copy by
 * it. This chapter defines the two standard measures of how close two states
 * are, says what each one means operationally, and proves the property the
 * rest of the field leans on: noise can only bring states closer.
 *
 * Eight parts on four pages:
 *
 *  - 01 the guessing game and Helstrom's best guess, ½(1 + D).
 *  - 02 the trace distance as the largest gap in any outcome's probability.
 *  - 03 fidelity: pure, one pure, and Uhlmann's general form.
 *  - 04 the two measures bound each other (Fuchs and van de Graaf).
 *  - 05 channels never increase the trace distance; unitaries keep it.
 *  - 06 n copies of two pure states: D = √(1 − Fⁿ).
 *  - 07 average gate fidelity, the number hardware sheets quote.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/densityMatrix.js, the module the state
 * tomography capstone shares; the chapter test pins the worked examples.
 */

const FIGURES = ['guess', 'gap', 'fidelity', 'bounds', 'contract', 'copies', 'gatefid']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="density_matrices" /> and <LessonLink id="quantum_channels" />: ρ, the Bloch ball, the Born rule as ⟨φ|ρ|φ⟩, and channels.</> },
  { k: 'Figures', v: '7, each computed from the states it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'The best single guess between ρ and σ, with equal odds, succeeds with probability ½(1 + D).', rests: 'Helstrom: measure the projector onto the positive part of ρ − σ. For a qubit that is the axis along r − s (Fig. 1).' },
  { claim: 'The trace distance D = ½ Σ |λ| over the eigenvalues of ρ − σ is the largest gap any outcome\'s probability can show.', rests: 'Every outcome probability is linear in ρ, so the gap is Tr P(ρ − σ), largest for the positive part (Fig. 2). For a qubit D = ½|r − s|.' },
  { claim: 'Fidelity F is the probability that one state passes a test for the other when that other is pure; in general it is Uhlmann\'s (Tr √(√ρ σ √ρ))².', rests: 'For pure states F = |⟨ψ|φ⟩|², and for one pure state F = ⟨ψ|ρ|ψ⟩ (Fig. 3).' },
  { claim: 'The two measures bound each other: 1 − √F ≤ D ≤ √(1 − F).', rests: 'Fuchs and van de Graaf. Pure pairs sit on the upper bound (Fig. 4).' },
  { claim: 'No channel increases the trace distance, and unitaries keep it.', rests: 'Contractivity. Depolarizing multiplies D by 1 − p (Fig. 5).' },
  { claim: 'n copies of two pure states are separated by √(1 − Fⁿ).', rests: 'The copies are pure with overlap Fⁿ (Fig. 6).' },
  { claim: 'Average gate fidelity is the mean over all pure inputs of how well each survives.', rests: 'The mean over six octahedron states is exact. Depolarizing gives 1 − p/2, a flip 1 − 2p/3 (Fig. 7).' },
]

export default function DistanceMeasuresChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('distance_measures', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="distance_measures"
        title="Telling States Apart"
        lede="Teleportation, error correction and networking all report a fidelity, each time defined only for the case at hand. This chapter defines the two standard ways to say how close two quantum states are, ties each to an experiment you could run, and shows why noise can only make states harder to tell apart."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Find the best measurement for telling two qubit states apart, and its success rate ½(1 + D).</li>
            <li>Compute the trace distance from ρ − σ, or for a qubit from the two Bloch vectors.</li>
            <li>Compute the fidelity of two pure states, of a pure and a mixed state, and say what it means.</li>
            <li>Use the bounds between fidelity and trace distance to read a reported fidelity.</li>
            <li>Explain why no channel can bring two states further apart.</li>
            <li>Read an average gate fidelity off a noise model.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-game') && (
      <Part
        id="part-game"
        index={1}
        eyebrow="The guessing game"
        title="How well can one measurement tell two states apart?"
        lede="A friend hands you a qubit in ρ or in σ, each with probability one half, and you must say which. The best you can do defines the distance between them."
      >
        <Split>
        <Prose>
          <p>
            You know both states exactly. You do not know which one you were
            given. You may make one measurement, then you must guess. If ρ and σ
            are orthogonal, such as |0⟩ and |1⟩, a Z measurement wins every time.
            If they are equal, nothing beats a coin, which wins half the time.
          </p>
          <p>
            Between those ends, the answer is a single number. Measure along an
            axis of the Bloch ball, given by a unit vector n, and guess ρ on the
            + outcome and σ on the − outcome. Write P(+ | ρ) for the chance of
            the + outcome when the state is ρ. The chance of winning is
          </p>
          <MathText value="P_{\text{win}}(\mathbf n) \;=\; \tfrac12\,P(+\,|\,\rho) + \tfrac12\,P(-\,|\,\sigma) \;=\; \tfrac12 + \tfrac14\,\mathbf n\cdot(\mathbf r - \mathbf s)" display />
          <p>
            where r and s are the Bloch vectors of ρ and σ. The dot product is
            largest when n points along r − s, the line from σ to ρ. Then the
            win rate is ½ + ¼|r − s|.
          </p>
          <p>
            Carl Helstrom proved in 1969 that no measurement of any kind does
            better. The best success is written ½(1 + D), where D is called the
            trace distance between ρ and σ. For a qubit, D = ½|r − s|: half the
            straight-line distance between the two points in the Bloch ball.
          </p>
          <p>
            Fig. 1 opens on |0⟩ and |+⟩. Before you touch the axis α, guess
            which does better, a Z measurement or the one on the dashed line.
            Then turn α onto the dashed line at 315°: Your rule climbs from
            0.750 to meet Best rule at 0.854, and no angle takes it higher.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="guess"
            label="Your measurement against the best one"
            caption="Pick ρ and σ, then turn your measurement axis α. The bar marked Your rule is your chance of winning. The dashed line is the best axis, along the line from σ to ρ, and the second bar is its success ½(1 + D). Turn α onto the dashed line (315° for the starting pair, |0⟩ and |+⟩) and the two bars meet. No axis gives a higher bar."
          >
            <DistGuess />
          </Figure>

          <Takeaway>
            With one copy and equal odds, the best guess between ρ and σ wins
            with probability ½(1 + D). D is the trace distance. For a qubit it
            is half the distance between the Bloch vectors.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="|0⟩ against |+⟩"
          question="ρ = |0⟩ and σ = |+⟩. How often does a Z measurement win, and how often does the best measurement win?"
          steps={[
            { do: 'r = (0, 0, 1) and s = (1, 0, 0), so r − s = (−1, 0, 1) and |r − s| = √2.', why: 'Bloch vectors of |0⟩ and |+⟩.' },
            { do: 'Z axis, n = (0, 0, 1): win = ½ + ¼ × 1 = 0.75.', why: 'n · (r − s) is the z component, 1.' },
            { do: 'Best axis, along (−1, 0, 1)/√2: win = ½ + ¼ × √2 = 0.854.', why: 'n · (r − s) = |r − s| there.' },
            { do: 'D = ½ × √2 = 0.707, and ½(1 + D) = 0.854.', why: 'The trace distance of a qubit pair.' },
          ]}
          answer={<p>A Z measurement wins 75% of the time. The best measurement, halfway between the Z and minus X directions, wins 85.4%. Nothing wins more often with one copy.</p>}
        />

        <SelfCheck
          question="ρ = |0⟩ and σ = |1⟩. What is D, and which measurement achieves the best guess?"
          answer="r − s = (0, 0, 2), so D = ½ × 2 = 1 and the win rate is 1. The best axis is z: a Z measurement tells |0⟩ from |1⟩ every time."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-trace') && (
      <Part
        id="part-trace"
        index={2}
        eyebrow="The trace distance"
        title="The largest gap in probability any outcome can show"
        lede="What one number says how far apart two states are, for any number of qubits? The trace distance, and it has a second meaning that explains it."
      >
        <Split>
        <Prose>
          <p>
            Take the difference matrix ρ − σ. It is Hermitian with trace 0, so
            its eigenvalues are real and add to zero: some positive, some
            negative. The trace distance is half the sum of their sizes:
          </p>
          <MathText value="D(\rho, \sigma) \;=\; \tfrac12 \sum_i |\lambda_i(\rho - \sigma)|" display />
          <p>
            For any measurement outcome with projector P, the gap between the
            two probabilities is Tr P(ρ − σ). This gap is largest when P is the
            projector onto the eigenvectors of ρ − σ with positive eigenvalues,
            and then it equals D. So D is the largest difference that any
            single outcome can show between the two states.
          </p>
          <p>
            That is what Helstrom's measurement does: it measures that
            projector and guesses ρ on the outcome that ρ makes more likely
            than σ does. Two facts follow at once. D = 0 only when ρ = σ. D = 1
            only when some outcome has probability 1 for ρ and 0 for σ, as Z
            does for |0⟩ and |1⟩, so one measurement tells them apart every
            time.
          </p>
          <p>
            In Fig. 2, turn the axis α through a full turn and watch the printed
            gap. Guess first whether any axis can push it past D. It cannot: the
            gap rises to D on the best axis and never above it.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="gap"
            label="The probability gap, axis by axis"
            caption="Pick two states and turn the axis α. The bars are the probabilities of the + outcome for ρ and for σ, and the gap between them is printed. The matrix is ρ − σ, with its two eigenvalues below. However you turn α, the gap never exceeds D, and it reaches D on the best axis."
          >
            <DistLargestGap />
          </Figure>

          <Takeaway>
            D = ½ Σ |λ| over the eigenvalues of ρ − σ. It is the largest gap in
            probability that any measurement outcome can show between ρ and σ.
          </Takeaway>

          <Trap
            claim="The trace distance is the distance between the matrices entry by entry."
            truth="It is built from the eigenvalues of ρ − σ, not from its entries. The entries change when you write the matrices in another basis; the eigenvalues do not, and they are what decide the best measurement."
          />
        </Rail>
        </Split>

        <Worked
          title="|0⟩ against I/2"
          question="ρ = |0⟩ and σ = I/2. Find D from ρ − σ and the best guess."
          steps={[
            { do: 'ρ has diagonal 1, 0. σ has diagonal 1/2, 1/2. Neither has corners.', why: 'Both are diagonal.' },
            { do: 'ρ − σ has diagonal 1/2 and −1/2, so its eigenvalues are ±1/2.', why: 'A diagonal matrix has its diagonal as eigenvalues.' },
            { do: 'D = ½(1/2 + 1/2) = 1/2.', why: 'Half the sum of the sizes.' },
            { do: 'Best guess: ½(1 + 1/2) = 0.75, by measuring Z and guessing ρ on 0.', why: 'The positive eigenvector of ρ − σ is |0⟩.' },
          ]}
          answer={<p>D = 0.5 and the best guess wins 75% of the time. Check with Bloch vectors: r = (0, 0, 1), s = 0, so D = ½|r − s| = 0.5.</p>}
        />

        <SelfCheck
          question="Why must the eigenvalues of ρ − σ add up to zero?"
          answer="The trace of ρ − σ is Tr ρ − Tr σ = 1 − 1 = 0, and the trace is the sum of the eigenvalues. So the positive ones exactly balance the negative ones, and D is also simply the sum of the positive eigenvalues."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-fidelity') && (
      <Part
        id="part-fidelity"
        index={3}
        eyebrow="Fidelity"
        title="The chance that one state passes a test for the other"
        lede="Is one number enough to say how close two states are? Fidelity measures closeness from the other end: 1 means identical, 0 means perfectly distinguishable."
      >
        <Split>
        <Prose>
          <p>
            For two pure states the fidelity is the squared overlap,
            F = |⟨ψ|φ⟩|². It is the probability that |φ⟩ passes a test for |ψ⟩:
            measure in a basis that contains |ψ⟩ and count the |ψ⟩ outcome.
            This is the convention the teleportation and networking lessons
            used.
          </p>
          <p>
            When one state is pure and the other is a mixture ρ, the same test
            gives F = ⟨ψ|ρ|ψ⟩. This is the copy score of the{' '}
            <LessonLink id="quantum_channels" /> lesson, and it is the number a
            tomography experiment reports against its target.
          </p>
          <p>
            For two mixed states the definition is Uhlmann's:
          </p>
          <MathText value="F(\rho, \sigma) \;=\; \Big(\mathrm{Tr}\,\sqrt{\sqrt{\rho}\;\sigma\,\sqrt{\rho}}\Big)^2 \qquad \text{for a qubit:}\quad F = \mathrm{Tr}\,\rho\sigma + 2\sqrt{\det\rho\,\det\sigma}" display />
          <p>
            It reduces to the two simpler forms whenever one state is pure, and
            it is symmetric: F(ρ, σ) = F(σ, ρ). Some books define fidelity
            without the square. This course always uses the squared form.
          </p>
          <p>
            Fidelity and trace distance are not two names for one thing. The
            figure shows two pairs with the same fidelity, 0.5, and different
            trace distances.
          </p>
          <p>
            In Fig. 3, pick |0⟩ with |+⟩ and then |0⟩ with I/2. Both read
            F = 0.500. Predict whether D stays the same: it does not, reading
            0.707 for the first and 0.500 for the second.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="fidelity"
            label="Same fidelity, different distance"
            caption="Pick a pair or set two states. The bars are the fidelity F and the trace distance D. |0⟩ with |+⟩ and |0⟩ with I/2 both have F = 0.500, yet D is 0.707 for the first pair and 0.500 for the second. |0⟩ with |1⟩ gives F = 0 and D = 1."
          >
            <DistFidelity />
          </Figure>

          <Takeaway>
            Fidelity F = |⟨ψ|φ⟩|² for pure states and ⟨ψ|ρ|ψ⟩ when ψ is pure.
            It is the chance of passing a test for the pure state. In general it
            is Uhlmann's formula, symmetric in ρ and σ.
          </Takeaway>

          <Trap
            claim="A fidelity of 0.5 means the states are halfway between identical and orthogonal, so any two pairs with F = 0.5 are equally easy to tell apart."
            truth="Fidelity and trace distance measure different things. |0⟩ and |+⟩ and the pair |0⟩ and I/2 share F = 0.5 but have different trace distances, so the best guess wins 85.4% for one and 75% for the other."
          />
        </Rail>
        </Split>

        <Worked
          title="Two fidelities of one half"
          question="Compute F for |0⟩ with |+⟩, and for |0⟩ with I/2."
          steps={[
            { do: '⟨0|+⟩ = 1/√2, so F(|0⟩, |+⟩) = 1/2.', why: 'Pure states: squared overlap.' },
            { do: 'F(|0⟩, I/2) = ⟨0|(I/2)|0⟩ = 1/2.', why: 'One pure state: ⟨ψ|ρ|ψ⟩.' },
            { do: 'Their trace distances are 0.707 and 0.5, from parts 01 and 02.', why: 'Already computed.' },
          ]}
          answer={<p>Both pairs have F = 0.5, but the pure pair is easier to tell apart: 85.4% against 75% for the best guess. Fidelity alone does not fix the distance.</p>}
        />

        <SelfCheck
          question="What is the fidelity between I/2 and itself, and between I/2 and any pure state?"
          answer="F(I/2, I/2) = 1, as for any state with itself. Against a pure state |ψ⟩ it is ⟨ψ|(I/2)|ψ⟩ = 1/2, whatever |ψ⟩ is: the maximally mixed state passes every pure test half the time."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-bounds') && (
      <Part
        id="part-bounds"
        index={4}
        eyebrow="Two measures, one corridor"
        title="Fidelity and trace distance bound each other"
        lede="If a paper reports only a fidelity, what does that tell you about the distance? Knowing one of the two numbers pins the other into a range."
      >
        <Split>
        <Prose>
          <p>
            Christopher Fuchs and Jeroen van de Graaf showed in 1999 that for any
            two states
          </p>
          <MathText value="1 - \sqrt{F} \;\le\; D \;\le\; \sqrt{1 - F}" display />
          <p>
            The upper bound is the useful one in practice. It turns a fidelity
            into a guarantee: if a prepared state has fidelity F with its
            target, then no experiment can tell the two apart with success
            above ½(1 + √(1 − F)).
          </p>
          <p>
            For two pure states the upper bound is an equality, D = √(1 − F).
            That is why the pure pair |0⟩ and |+⟩ had D = √0.5 = 0.707 in part
            01. Mixed pairs fall below it.
          </p>
          <p>
            In Fig. 4, the dots are random state pairs between the two curves.
            Predict where the dots go when you choose Pure states only: they
            jump onto the upper solid curve, D = √(1 − F), and none fall below.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="bounds"
            label="Random pairs of states, between the two bounds"
            caption="Each dot is a pair of qubit states drawn at random from the ball, placed by its fidelity (across) and trace distance (up). The solid curve is √(1 − F) and the dashed curve is 1 − √F. Every dot lies between them. Choose Pure states only and the dots move onto the solid curve."
          >
            <DistBounds />
          </Figure>

          <Takeaway>
            1 − √F ≤ D ≤ √(1 − F). Pure pairs sit on the upper bound. A high
            fidelity caps how well any experiment can tell two states apart.
          </Takeaway>

          <RealWorld title="Where you meet this">
            The <Link to="/projects/quantum-state-tomography" className="lesson-link">state tomography project</Link>{' '}
            rebuilds a state from measurement counts and scores it against its
            target by both fidelity and trace distance.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Reading a reported fidelity of 0.99"
          question="A tomography experiment reports F = 0.99 between the prepared state and its target. What does that guarantee?"
          steps={[
            { do: 'Upper bound: D ≤ √(1 − 0.99) = √0.01 = 0.1.', why: 'Fuchs and van de Graaf.' },
            { do: 'So any experiment that tries to tell prepared from target, one copy at a time, wins at most ½(1 + 0.1) = 0.55.', why: 'The best guess is ½(1 + D).' },
            { do: 'Lower bound: D ≥ 1 − √0.99 = 0.005.', why: 'The other side of the corridor.' },
          ]}
          answer={<p>A fidelity of 0.99 means the trace distance is between 0.005 and 0.1. With one copy, no test catches the difference much more often than a coin would.</p>}
        />

        <SelfCheck
          question="Two pure states have fidelity 0.36. What is their trace distance?"
          answer="For pure states D = √(1 − F) exactly, so D = √0.64 = 0.8, and the best single guess wins 90% of the time."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-contract') && (
      <Part
        id="part-contract"
        index={5}
        eyebrow="Noise only blurs"
        title="No channel brings two states further apart"
        lede="Can any processing of a qubit make two states easier to tell apart? No, and one inequality explains why noise always costs you and never helps."
      >
        <Split>
        <Prose>
          <p>
            Apply the same channel 𝓔 to both states. Then
          </p>
          <MathText value="D\big(\mathcal{E}(\rho),\, \mathcal{E}(\sigma)\big) \;\le\; D(\rho, \sigma)" display />
          <p>
            The reason is short. Any test you could run after the channel is
            also a test you could run before it: apply the channel yourself,
            then measure. So the best test after the channel is one of the
            tests available before, and it cannot win more often. This is
            called contractivity, and fidelity obeys the mirror rule: a channel
            never lowers it.
          </p>
          <p>
            A unitary keeps D exactly, because it can be undone. In the Bloch
            ball it is a rotation, which keeps every distance. Depolarizing
            shrinks the whole ball by 1 − p, so it multiplies D by 1 − p.
            Damping squashes the ball unevenly, so how much it shrinks D depends
            on where the two states are.
          </p>
          <p>
            In Fig. 5, pick a pair and a channel, then raise its strength.
            Predict which way the second bar moves: D after is never longer than
            D before, and under depolarizing it holds the ratio 1 − p exactly.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="contract"
            label="Distance before and after a channel"
            caption="Pick two states and a channel. The hollow dots are the states before, the filled dots after, and a line joins the two filled dots. The bars compare D before and after. Move every control: the second bar is never longer than the first. Depolarizing keeps the ratio at exactly 1 − p."
          >
            <DistContract />
          </Figure>

          <Takeaway>
            D(𝓔(ρ), 𝓔(σ)) ≤ D(ρ, σ) for every channel 𝓔. Unitaries keep D;
            depolarizing multiplies it by 1 − p. Processing never makes states
            easier to tell apart.
          </Takeaway>

          <Trap
            claim="A clever enough circuit after the noise could undo it and recover the original distance."
            truth="Not on the qubit alone. Any circuit you run is another channel, and channels in a row only shrink D further. Error correction works differently: it spreads one qubit over several before the noise. For the errors the code is built to catch, the encoded states stay as far apart as before, so nothing needs to be recovered."
          />
        </Rail>
        </Split>

        <Worked
          title="|0⟩ and |1⟩ through depolarizing noise"
          question="Send |0⟩ and |1⟩ through depolarizing with p = 0.3. What are D and the best guess afterwards?"
          steps={[
            { do: 'Before: r = (0, 0, 1), s = (0, 0, −1), D = 1.', why: 'Orthogonal states.' },
            { do: 'After: r = (0, 0, 0.7), s = (0, 0, −0.7).', why: 'Depolarizing multiplies each vector by 1 − p.' },
            { do: 'D = ½ × 1.4 = 0.7, and the best guess wins ½(1 + 0.7) = 0.85.', why: 'Half the distance between the points.' },
          ]}
          answer={<p>A bit sent as |0⟩ or |1⟩ through this channel is read correctly 85% of the time at best. No decoding of a single qubit can recover the lost 15%.</p>}
        />

        <SelfCheck
          question="A channel takes every state to |0⟩. What does it do to the trace distance of any pair?"
          answer="It sets it to 0: both states come out as |0⟩, so no test can tell them apart. That is the extreme case of contractivity. Amplitude damping at p = 1 is this channel."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-copies') && (
      <Part
        id="part-copies"
        index={6}
        eyebrow="More copies"
        title="Several copies make two states easier to tell apart"
        lede="If one copy of a state is often misread, what do several copies buy you? One copy of |0⟩ or |+⟩ is often misread; five copies almost never are."
      >
        <Split>
        <Prose>
          <p>
            Suppose you get n copies of the unknown state, all the same. Then
            you are telling apart ρ⊗ρ⊗…⊗ρ and σ⊗σ⊗…⊗σ, two states of n qubits.
            For pure states the overlap of the copies is the product of the
            overlaps, so their fidelity is Fⁿ, and the pure-state equality from
            part 04 gives
          </p>
          <MathText value="D_n \;=\; \sqrt{1 - F^{\,n}}" display />
          <p>
            As n grows, Fⁿ falls to zero for any F below 1, so D<sub>n</sub>{' '}
            rises to 1. Copies are how experiments separate states that are
            close. Any two pure states with F &lt; 1 can be told apart as
            reliably as you like with enough copies, but the closer F is to 1
            the more copies it takes.
          </p>
          <p>
            This is also why no-cloning matters. If you could copy one unknown
            qubit, you could make many copies and identify it, which would let
            you tell apart states that a single copy cannot.
          </p>
          <p>
            In Fig. 6, set F = 0.50 and step n from 1 upward. Guess how fast the
            best success climbs: it goes from 0.854 at one copy to 0.992 at five,
            and pushing F toward 1 flattens the curve so close states need many.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="copies"
            label="Best success against the number of copies"
            caption="Set the overlap F of two pure states and the number of copies n. The curve is the best success ½(1 + √(1 − Fⁿ)) for n = 1 to 20, and the dot is your n. At F = 0.50 one copy gives 0.854 and five give 0.992. Push F toward 1 and the curve flattens: close states need many copies."
          >
            <DistCopies />
          </Figure>

          <Takeaway>
            n copies of two pure states have trace distance √(1 − Fⁿ), which
            climbs toward 1. More copies always help, and close states need
            many.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="Five copies of |0⟩ or |+⟩"
          question="You get five copies of either |0⟩ or |+⟩. How often does the best guess win?"
          steps={[
            { do: 'One copy has F = 1/2. Five copies have F = (1/2)⁵ = 1/32.', why: 'Overlaps multiply.' },
            { do: 'D₅ = √(1 − 1/32) = √(31/32) = 0.984.', why: 'Pure-state formula.' },
            { do: 'Best guess: ½(1 + 0.984) = 0.992.', why: 'Helstrom on the five-copy states.' },
          ]}
          answer={<p>Five copies win 99.2% of the time, against 85.4% for one copy. Five is also the fewest copies that reach 99%.</p>}
        />

        <SelfCheck
          question="Two pure states have F = 0.99. Roughly how much does a second copy help?"
          answer="D₁ = √0.01 = 0.1 and D₂ = √(1 − 0.9801) = √0.0199 ≈ 0.141. The best guess goes from 0.55 to about 0.57. Close states improve slowly, which is why high fidelities are hard to verify."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-gate') && (
      <Part
        id="part-gate"
        index={7}
        eyebrow="Gate fidelity"
        title="How good is a gate? Average over every input"
        lede="A hardware sheet says a gate has fidelity 99.9%. That number is a fidelity averaged over all the states the gate could act on."
      >
        <Split>
        <Prose>
          <p>
            A real gate is the ideal unitary followed by some noise channel 𝓔.
            Undo the ideal part and ask how well each pure input |ψ⟩ survives
            the noise: ⟨ψ|𝓔(|ψ⟩⟨ψ|)|ψ⟩, the fidelity of the output with the input.
          </p>
          <p>
            Different inputs survive differently. A phase flip leaves |0⟩ and
            |1⟩ alone and damages |+⟩. So one number needs an average over all
            pure states, called the average gate fidelity:
          </p>
          <MathText value="\bar F(\mathcal E) \;=\; \int d\psi\; \langle\psi|\,\mathcal{E}\big(|\psi\rangle\langle\psi|\big)\,|\psi\rangle" display />
          <p>
            The integral averages over every point of the Bloch sphere, each
            weighted equally. For one qubit there is a shortcut: the quantity
            is a quadratic function of the input's Bloch vector, and the average
            over the six states ±x, ±y, ±z equals the average over the sphere
            for every quadratic. So six numbers give the exact answer.
            Depolarizing at p gives 1 − p/2. A bit or phase flip gives
            1 − 2p/3.
          </p>
          <p>
            In Fig. 7, choose the phase flip and raise p. Predict which bars
            fall: |0⟩ and |1⟩ stay at 1 while the other four drop, and the mean
            is the single number a spec sheet would quote.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="gatefid"
            label="Six inputs and their average"
            caption="Choose a channel and its strength. Each bar shows how well one of the six states ±x, ±y, ±z survives. Their mean is the average gate fidelity over every pure input. Depolarizing gives six equal bars. A phase flip leaves |0⟩ and |1⟩ at 1 and pulls the other four down."
          >
            <DistGateFidelity />
          </Figure>

          <Takeaway>
            Average gate fidelity is the fidelity of output with input,
            averaged over every pure input. For one qubit, six inputs give it
            exactly. Depolarizing: 1 − p/2.
          </Takeaway>

          <RealWorld title="Reading a spec sheet">
            Hardware teams quote one- and two-qubit gate fidelities from
            randomized benchmarking, which estimates this average without
            tomography. A two-qubit gate at 99.5% has an infidelity of 0.005,
            so a circuit with 200 such gates already expects about one error.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="A phase flip at p = 0.3"
          question="Find the average gate fidelity of the phase flip with p = 0.3."
          steps={[
            { do: '|0⟩ and |1⟩ are untouched by Z, so each survives with fidelity 1.', why: 'Z only changes a phase between them.' },
            { do: '|±⟩ and |±i⟩ survive with probability 1 − p = 0.7 each.', why: 'A Z turns |+⟩ into |−⟩, which fails the test.' },
            { do: 'Average: (2 × 1 + 4 × 0.7)/6 = 4.8/6 = 0.8.', why: 'The six states give the sphere average exactly.' },
            { do: 'Check: 1 − 2p/3 = 1 − 0.2 = 0.8.', why: 'The closed form for a flip.' },
          ]}
          answer={<p>The average gate fidelity is 0.80, although the worst input survives only 70% of the time. An average can hide a weak direction.</p>}
        />

        <SelfCheck
          question="A depolarizing gate has average gate fidelity 0.995. What is p?"
          answer="1 − p/2 = 0.995, so p/2 = 0.005 and p = 0.01: the gate replaces the state with I/2 one time in a hundred."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-claims') && (
      <Part
        id="part-claims"
        index={8}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
        lede="Seven claims, each next to the formula or the figure that supports it."
      >
        <Split>
        <div className="fig-nm-recap">
          <table>
            <thead>
              <tr>
                <th scope="col">Claim</th>
                <th scope="col">What it rests on</th>
              </tr>
            </thead>
            <tbody>
              {RECAP.map((r) => (
                <tr key={r.claim}>
                  <th scope="row">{r.claim}</th>
                  <td>{r.rests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Rail>
          <Takeaway>
            Trace distance says how well one measurement can tell two states
            apart. Fidelity says how well one passes a test for the other. They
            bound each other, and no channel can improve either.
          </Takeaway>

          <SelfCheck
            question="In one sentence: why does a noisy channel always make states harder to tell apart?"
            answer="Because any test you could run after the channel can also be run before it, by applying the channel yourself, so the best test afterwards can never beat the best test before."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below lets you play the guessing game with two states of your choice, with and without noise. The next lesson, <LessonLink id="quantum_entropy" />, counts how much information a state can carry and proves the Holevo bound.</>}
        settled={[
          'Find the best measurement between two qubit states and its success ½(1 + D).',
          'Compute the trace distance from ρ − σ or from two Bloch vectors.',
          'Compute fidelity for pure, one-pure and qubit mixed pairs.',
          'Read a reported fidelity through the Fuchs and van de Graaf bounds.',
          'Explain why no channel increases the trace distance.',
          'Compute the average gate fidelity of a one-qubit noise channel.',
        ]}
        deferred={[
          {
            k: 'Unequal odds and many outcomes',
            v: 'The guess here had equal odds for ρ and σ. With odds q and 1 − q the best success is ½(1 + Σ |λ|), summed over the eigenvalues of qρ − (1 − q)σ, and with three or more states there is no closed form in general.',
          },
          {
            k: 'Distance between channels',
            v: 'Comparing two gates by average fidelity can hide a weak input. The stricter measure, the diamond norm, takes the worst input, including halves of entangled pairs.',
          },
          {
            k: 'Using this on data',
            v: <>The <Link to="/projects/quantum-state-tomography" className="lesson-link">state tomography project</Link> rebuilds ρ from counts and reports exactly these two numbers against its target.</>,
          },
          {
            k: 'Further reading',
            v: 'Nielsen and Chuang, Quantum Computation and Quantum Information, Section 9.2 (trace distance, contractivity, fidelity and how the two relate) and Section 9.3 (how well a channel preserves a state, the source of gate fidelity). Wilde, Quantum Information Theory, on distance measures. Manenti and Motta, Quantum Information Science, on fidelity.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
