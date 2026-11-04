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
import QcKraus from './figures/QcKraus.jsx'
import QcEllipsoid from './figures/QcEllipsoid.jsx'
import QcEnvironment from './figures/QcEnvironment.jsx'
import QcSameChannel from './figures/QcSameChannel.jsx'
import QcChoi from './figures/QcChoi.jsx'
import QcCompose from './figures/QcCompose.jsx'
import QcClone from './figures/QcClone.jsx'
import './chapters.css'

/**
 * Quantum channels, in QTM 04 Classical and Quantum Information Theory: the
 * first quantum chapter after the classical pair (shannon_entropy,
 * channel_coding), and the one distance_measures and quantum_entropy assume.
 *
 * The noise lesson described four noise processes as rules on the Bloch
 * vector. The density matrices lesson supplied ρ. This chapter writes every
 * physical process, noise included, as one kind of map on ρ, and asks where
 * those maps come from and what they cannot do.
 *
 * Eight parts on four pages:
 *
 *  - 01 the Kraus form ρ → Σ K ρ K†, and Σ K†K = I.
 *  - 02 every qubit channel is r → M r + c: the ball becomes an ellipsoid.
 *  - 03 the environment picture: a unitary on qubit and environment, then a
 *    partial trace. Leaking energy is damping; being looked at is dephasing.
 *  - 04 two different Kraus sets can be the same channel.
 *  - 05 complete positivity: the transpose keeps a qubit a state but breaks
 *    half of Φ+, so it is not a channel.
 *  - 06 composing channels; unital channels never raise purity, damping can.
 *  - 07 no-cloning from linearity, with a score for the best a CNOT can do.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/densityMatrix.js; the chapter test pins
 * the worked examples against it.
 */

const FIGURES = ['kraus', 'ellipsoid', 'environment', 'same', 'choi', 'compose', 'clone']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="noise_model" /> and <LessonLink id="density_matrices" />: the four noise channels as Bloch rules, ρ, the Bloch ball and the partial trace.</> },
  { k: 'Figures', v: '7, each computed from the channel it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Every physical process on a quantum system is a channel, ρ → Σ K ρ K†, with Σ K†K = I.', rests: 'The Kraus form (Fig. 1). The completeness sum is exactly what keeps the trace at 1. A gate is the case of one Kraus operator, U.' },
  { claim: 'A one-qubit channel moves the Bloch vector by r → M r + c, so it maps the ball to an ellipsoid inside it.', rests: 'ρ out is linear in ρ in, and the Bloch vector is linear in ρ (Fig. 2).' },
  { claim: 'Every channel is a unitary on the system and an environment, followed by tracing the environment away.', rests: 'The Kraus operators are read off the unitary, Kₖ = ⟨k|U|0⟩ (Fig. 3). The pair stays pure; the system alone does not.' },
  { claim: 'Two Kraus sets that give the same output for every input are the same channel.', rests: 'A random Z with probability 1/2 and an unread Z measurement have different operators and identical outputs (Fig. 4).' },
  { claim: 'A channel must be completely positive: it must keep states states even when it acts on half of a pair.', rests: 'The transpose passes the one-qubit test and fails on half of Φ+ with an eigenvalue of −1/2 (Fig. 5).' },
  { claim: 'Channels compose, and a unital channel never raises purity.', rests: 'Depolarizing twice at 0.2 is once at 0.36. Damping is not unital and takes I/2 toward |0⟩ (Fig. 6).' },
  { claim: 'No channel copies an unknown state.', rests: 'A copier that works on |0⟩ and |1⟩ is forced by linearity to make an entangled pair from |+⟩, whose halves are I/2 (Fig. 7).' },
]

export default function QuantumChannelsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('quantum_channels', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="quantum_channels"
        title="Quantum Channels"
        lede="The noise lesson gave four rules for how errors move a Bloch vector. This chapter gives the one form every physical process takes, gates and noise alike: a channel, which maps one density matrix to another. It then asks where channels come from, what makes a map a channel, and what no channel can do."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Apply a channel to ρ from its Kraus operators, and check that they form a channel.</li>
            <li>Describe any qubit channel as a map r → M r + c of the Bloch vector.</li>
            <li>Build a channel from a unitary on the qubit and its environment, and read its Kraus operators off.</li>
            <li>Explain why two different Kraus sets can be the same channel.</li>
            <li>Say why the transpose is not a channel, using half of an entangled pair.</li>
            <li>Show from linearity that no channel copies an unknown state.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-kraus') && (
      <Part
        id="part-kraus"
        index={1}
        eyebrow="The Kraus form"
        title="A channel maps one density matrix to another"
        lede="What one formula covers a gate, noise, and even a measurement nobody reads? A gate acts on ρ as U ρ U†, and noise acts as a weighted sum of such terms. Both are special cases of it."
      >
        <Split>
        <Prose>
          <p>
            A gate U turns a pure state |ψ⟩ into U|ψ⟩. Its density matrix turns
            into U|ψ⟩⟨ψ|U†, where U† (U dagger) is the conjugate transpose of U.
            Because ρ is a weighted sum of such outer products, a gate acts on
            every ρ in the same way: ρ → U ρ U†.
          </p>
          <p>
            Noise is a gate that happens only some of the time. The bit flip of
            the <LessonLink id="noise_model" /> lesson applies X with
            probability p and nothing otherwise, so ρ becomes (1 − p) ρ + p XρX.
            Write the weights inside the operators, √(1 − p) I and √p X, and
            this is a sum of terms of the form K ρ K†.
          </p>
          <p>
            Depolarizing needs four such terms. With probability p it replaces
            ρ by I/2, and I/2 is the average of ρ, XρX, YρY and ZρZ. So its
            operators are √(1 − 3p/4) I and √(p/4) times each of X, Y and Z.
            The p here is the noise lesson's p for all four channels.
          </p>
          <MathText value="\mathcal{E}(\rho) \;=\; \sum_k K_k\, \rho\, K_k^{\dagger}, \qquad \sum_k K_k^{\dagger} K_k \;=\; I" display />
          <p>
            A map of this form is called a quantum channel, and the matrices
            K<sub>k</sub> are its Kraus operators. The second condition, called
            completeness, is what keeps the trace of ρ at 1, so the output
            probabilities still add to 1. A gate is the channel with one Kraus
            operator, U, and U†U = I is completeness.
          </p>
          <p>
            Every physical process on a quantum system has this form: a gate, a
            noise process, a gate with noise, even a measurement whose result
            nobody reads. Part 03 shows why.
          </p>
          <p>
            Pick a channel in Fig. 1 and move the strength slider. Before you
            read the bottom grid, predict what Σ K†K has to be for the output to
            stay a valid state: it holds at the identity for every channel and
            every p.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="kraus"
          label="Kraus operators acting on ρ"
          caption="Pick a channel, its strength p and an input state. The top row is the channel's Kraus operators. Below, ρ in becomes ρ out = Σ K ρ K†, and the last grid is Σ K†K. Move p anywhere: Σ K†K stays the identity, which is why the output trace stays 1. Try the phase flip on |+⟩ and watch only the corners shrink."
        >
          <QcKraus />
        </Figure>

          <Takeaway>
            A channel is ρ → Σ K ρ K† with Σ K†K = I. A gate is the case of one
            Kraus operator. Noise needs two or more.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="A phase flip on |+⟩, in matrices"
          question="Apply the phase flip with p = 0.1 to |+⟩⟨+|, whose four entries are all 1/2."
          steps={[
            { do: 'The Kraus operators are √0.9 I and √0.1 Z.', why: 'Nothing with probability 0.9, a Z with probability 0.1.' },
            { do: 'Z ρ Z flips the sign of the corners and keeps the diagonal: 1/2 on the diagonal, minus 1/2 in the corners.', why: 'Z multiplies the second row and the second column by minus 1, so a corner is multiplied once and a diagonal entry twice or not at all.' },
            { do: 'ρ out = 0.9 ρ + 0.1 ZρZ: diagonal 1/2, corners 0.9 × 1/2 − 0.1 × 1/2 = 0.4.', why: 'Each entry is the weighted sum.' },
            { do: 'Completeness: 0.9 I†I + 0.1 Z†Z = 0.9 I + 0.1 I = I.', why: 'Z†Z = Z² = I.' },
          ]}
          answer={<p>The corners fall from 0.5 to 0.4, a factor of 1 − 2p, and the diagonal does not move. In Bloch terms x goes from 1 to 0.8: the phase flip rule of the noise lesson, now read off a matrix.</p>}
        />

        <SelfCheck
          question="Write the Kraus operators of the bit flip with probability p, and check completeness."
          answer="√(1 − p) I and √p X. Then (1 − p) I†I + p X†X = (1 − p) I + p I = I, because X†X = X² = I."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-ellipsoid') && (
      <Part
        id="part-ellipsoid"
        index={2}
        eyebrow="The Bloch picture"
        title="A qubit channel turns the ball into an ellipsoid"
        lede="What shape does a channel's action take on the Bloch ball? The noise lesson drew each channel as a rule on (x, y, z), and every qubit channel's rule has the same shape: stretch, then shift."
      >
        <Split>
        <Prose>
          <p>
            A channel is linear in ρ: the output of a mixture is the same
            mixture of the outputs. The Bloch vector is linear in ρ too, since
            x = Tr(ρX) and so on. So for every one-qubit channel there is a 3 by 3
            matrix M and a vector c with
          </p>
          <MathText value="\mathbf r \;\mapsto\; M\,\mathbf r + \mathbf c" display />
          <p>
            The vector c is where the centre of the ball, I/2, lands. M
            stretches, squashes, turns or reflects. A map of this shape is
            called affine, and it sends a sphere to an ellipsoid. So every
            channel takes the Bloch ball to an ellipsoid that sits inside the
            ball.
          </p>
          <p>
            A channel that leaves I/2 where it is (c = 0) is called unital.
            Bit flip, phase flip and depolarizing are unital: their ellipsoids
            are centred. Amplitude damping is not. Its c points up the z axis,
            toward |0⟩, which is the destination the noise lesson described.
          </p>
          <p>
            In Fig. 2, switch between depolarizing and damping. Predict which
            one keeps its ellipse centred on the middle of the ball: the unital
            one does, while damping lifts its centre toward |0⟩.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="ellipsoid"
          label="The image of the Bloch sphere under a channel"
          caption="The dashed circle is the x-z slice of the sphere of pure states. The filled ellipse is where the channel sends it, and the dots are the images of |0⟩, |1⟩, |+⟩ and |−⟩. Depolarizing gives a smaller circle with the same centre. Damping gives an ellipse squashed more along z than along x, with its centre lifted toward |0⟩."
        >
          <QcEllipsoid />
        </Figure>

          <Takeaway>
            Every qubit channel is r → M r + c. It maps the Bloch ball to an
            ellipsoid inside it. Unital channels have c = 0; damping does not.
          </Takeaway>

          <Trap
            claim="A channel can only shrink the Bloch vector."
            truth="Not always. Damping sends I/2, with length 0, to a point above the centre. Any channel with c ≠ 0 can lengthen some vectors. What no channel does is send a state outside the ball."
          />
        </Rail>
        </Split>

        <Worked
          title="Amplitude damping at p = 0.36"
          question="Find M and c for damping with p = 0.36, and use them to find where |1⟩ lands."
          steps={[
            { do: 'From the noise lesson, x and y are multiplied by √(1 − p) = √0.64 = 0.8, and z goes to (1 − p) z + p = 0.64 z + 0.36.', why: 'The damping rule.' },
            { do: 'So M has 0.8, 0.8 and 0.64 on its diagonal, and c = (0, 0, 0.36).', why: 'Read the stretch and the shift off the rule.' },
            { do: '|1⟩ has r = (0, 0, −1). Its image is z = 0.64 × (−1) + 0.36 = −0.28.', why: 'Apply M, then add c.' },
            { do: 'Check: |1⟩ survives with probability 0.64, so P(0) = 0.36 and z = P(0) − P(1) = −0.28.', why: 'z is the difference of the two populations.' },
          ]}
          answer={<p>|1⟩ lands at (0, 0, −0.28), inside the ball. The ellipsoid has semi-axes 0.8, 0.8 and 0.64 and its centre is 0.36 above the middle.</p>}
        />

        <SelfCheck
          question="The bit flip with probability p keeps x and multiplies y and z by 1 − 2p. What does its ellipsoid look like at p = 1/2?"
          answer="M has 1, 0 and 0 on its diagonal and c = 0. The whole ball is squashed onto the x axis: a line segment from |−⟩ to |+⟩. Every state keeps its x value and loses its y and z."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-environment') && (
      <Part
        id="part-environment"
        index={3}
        eyebrow="Where Kraus operators come from"
        title="Noise is a unitary on a larger system, seen from inside"
        lede="Where do a channel's Kraus operators come from? A qubit is never alone: let it interact with its surroundings by an ordinary unitary, then ignore them, and the result is a channel."
      >
        <Split>
        <Prose>
          <p>
            Call everything the qubit could interact with the environment, E.
            Model it as one extra qubit that starts in |0⟩. The qubit and E
            together evolve by a unitary U, because the pair is a closed system.
            Nobody looks at E afterwards, so the qubit's state is the partial
            trace over E, as in the <LessonLink id="density_matrices" /> lesson.
          </p>
          <MathText value="\mathcal{E}(\rho) \;=\; \mathrm{tr}_E \Big[\, U \big(\rho \otimes |0\rangle\langle 0|\big) U^{\dagger} \Big] \;=\; \sum_k K_k\, \rho\, K_k^{\dagger}, \qquad K_k \;=\; \langle k|_E\, U\, |0\rangle_E" display />
          <p>
            Each Kraus operator is one slice of the unitary: K<sub>k</sub> is
            what U does to the qubit when E starts in |0⟩ and ends in |k⟩.
            Completeness holds automatically, because U is unitary.
          </p>
          <p>
            Two interactions give two channels of the noise lesson. If the
            qubit hands its energy to E, |1⟩|0⟩ → cos θ |1⟩|0⟩ − sin θ |0⟩|1⟩,
            the result is amplitude damping with p = sin²θ. (The minus sign is
            the figure's choice of rotation. It makes K₁ = −√p |0⟩⟨1|, and the
            sign cancels in K ρ K†.) If E turns by θ only when the qubit is
            |1⟩, then E partly records the Z value, and the result is a phase
            flip with p = (1 − cos θ)/2. At θ = 90° this second interaction acts
            as a CNOT, and E holds a full copy of the Z value.
          </p>
          <p>
            The converse is also true: every channel can be built this way,
            with a large enough environment. This is called the Stinespring
            picture. It explains why channels are the right description: noise
            is ordinary quantum evolution of a system we cannot see all of.
          </p>
          <p>
            Trace out the qubit instead of E and you get a second channel, the
            complementary channel: it gives what the environment ends up
            holding. For a pure input the pair stays pure, so the qubit and E
            end with the same nonzero eigenvalues. Damping with p = 1/4 on |1⟩
            leaves the qubit with eigenvalues 1/4 and 3/4, and E with 3/4 and
            1/4. Whatever the qubit loses, E has.
          </p>
          <p>
            In Fig. 3, pick the leak interaction and raise θ. Watch the two
            small grids: the qubit and environment together keep purity 1,
            while the qubit alone falls below it. Predict where the purity the
            qubit loses has gone.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="environment"
          label="A qubit, its environment, and the channel left behind"
          caption="Pick an interaction and its angle θ. The large grid is the qubit and environment after U, written |qubit, environment⟩. The small grids are each part alone, and the bottom row is the two Kraus operators read off U. The pair keeps purity 1 for every θ. The qubit alone loses purity: whatever it shared with E is now out of reach."
        >
          <QcEnvironment />
        </Figure>

          <Takeaway>
            A channel is a unitary on the system and an environment, followed by
            a partial trace over the environment. Its Kraus operators are
            K<sub>k</sub> = ⟨k|U|0⟩.
          </Takeaway>

          <RealWorld title="Decoherence is information leaking out">
            A superconducting qubit loses phase when stray two-level defects or
            photons in the circuit pick up which state it was in. Nothing
            needs to hit the qubit hard. It is enough that something nearby
            records its Z value.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="A CNOT onto the environment"
          question="The qubit controls a CNOT onto E, which starts in |0⟩. Find the Kraus operators and the output for the input |+⟩."
          steps={[
            { do: 'U|0⟩|0⟩ = |0⟩|0⟩ and U|1⟩|0⟩ = |1⟩|1⟩.', why: 'The CNOT flips E only when the qubit is 1.' },
            { do: 'K₀ = ⟨0|U|0⟩ keeps the qubit\'s |0⟩ part and drops its |1⟩ part: K₀ = |0⟩⟨0|. Likewise K₁ = |1⟩⟨1|.', why: 'E ends in |0⟩ exactly when the qubit is 0.' },
            { do: 'For |+⟩: K₀ρK₀† + K₁ρK₁† keeps the diagonal 1/2, 1/2 and removes the corners.', why: 'Each projector keeps one diagonal entry.' },
            { do: 'The pair is (|0⟩|0⟩ + |1⟩|1⟩)/√2, which is Φ+.', why: 'The CNOT entangled the qubit with E.' },
          ]}
          answer={<p>The qubit alone is I/2, although the pair is pure. Because E holds the Z value, the qubit has lost its phase: the channel is the phase flip with p = 1/2.</p>}
        />

        <SelfCheck
          question="In the leak interaction, what is the probability that E ends in |1⟩ when the qubit starts in |1⟩?"
          answer="sin²θ. The state after U is cos θ |1⟩|0⟩ − sin θ |0⟩|1⟩, so E is found in |1⟩ with probability sin²θ, which is the damping probability p. The energy the qubit lost is now in E."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-freedom') && (
      <Part
        id="part-freedom"
        index={4}
        eyebrow="One channel, many stories"
        title="Different Kraus operators can describe the same channel"
        lede="Can two different noise processes be the same channel? The density matrices lesson found different recipes for one ρ, and channels have the same freedom: different stories about the noise can give one map."
      >
        <Split>
        <Prose>
          <p>
            Two channels are the same channel when they give the same output
            for every input ρ. They need not have the same Kraus operators.
          </p>
          <p>
            Take two stories. In the first, a Z error happens with probability
            1/2: K = I/√2 and Z/√2. In the second, the environment measures Z
            and nobody reads the result: K = |0⟩⟨0| and |1⟩⟨1|, as in part 03.
            The first gives (ρ + ZρZ)/2 and the second gives the diagonal of ρ.
            These are equal, because ZρZ flips the sign of the corners and
            leaves the diagonal.
          </p>
          <p>
            So no experiment on the qubit can tell a random Z error from an
            unread measurement. This is the same lesson as two recipes for one
            ρ: what can be observed is the channel, not the story behind it.
          </p>
          <p>
            In general, two Kraus sets give the same channel exactly when one is
            a unitary mixture of the other: each new K is a fixed combination
            Σ u<sub>kj</sub> K<sub>j</sub> of the old ones, with the numbers
            u<sub>kj</sub> forming a unitary matrix. You will not need the
            general rule here. In Fig. 4, move the p and input-angle sliders and
            compare the two output grids: predict whether they can ever disagree,
            and watch them stay equal everywhere.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="same"
          label="A random Z, and an environment that records Z"
          caption="Story 1 applies Z with probability p. Story 2 has the environment partly record the Z value, keeping a fraction 1 − 2p of the coherence. The Kraus operators differ, but move the p and input-angle sliders anywhere: the two output matrices stay equal. At p = 0.50 story 2 is a pair of projectors, a Z measurement nobody reads."
        >
          <QcSameChannel />
        </Figure>

          <Takeaway>
            A channel is defined by what it does to every ρ, not by its Kraus
            operators. Different Kraus sets can be the same channel, and then no
            experiment can tell them apart.
          </Takeaway>

          <Trap
            claim="If the noise comes from the environment measuring the qubit, the qubit must have collapsed, so it is different from a random Z."
            truth="From the qubit's side it is not different. Without the record, the qubit is described by the same ρ either way. A difference would appear only to someone who could read the environment."
          />
        </Rail>
        </Split>

        <Worked
          title="Why the two stories agree at p = 1/2"
          question="Take any ρ with diagonal a, d and corners b, b*. Apply both Kraus sets."
          steps={[
            { do: 'Story 1: ZρZ has diagonal a, d and corners −b, −b*. The average (ρ + ZρZ)/2 has diagonal a, d and corners 0.', why: 'Z multiplies each corner by minus 1.' },
            { do: 'Story 2: |0⟩⟨0|ρ|0⟩⟨0| keeps only a in the top left. |1⟩⟨1|ρ|1⟩⟨1| keeps only d in the bottom right.', why: 'A projector keeps one row and one column.' },
            { do: 'Their sum has diagonal a, d and corners 0.', why: 'The same matrix as story 1.' },
          ]}
          answer={<p>Both stories keep the populations and erase the coherence, for every input. They are one channel, called complete dephasing.</p>}
        />

        <SelfCheck
          question="Story 1 at p = 0 has K = I and 0. Story 2 at p = 0 has K = I and a zero matrix as well. Is that a coincidence?"
          answer="No. At p = 0 both stories leave the qubit alone, so both are the identity channel, and the zero matrix contributes nothing. A Kraus operator that is zero can always be added or dropped."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-cp') && (
      <Part
        id="part-cp"
        index={5}
        eyebrow="What makes a map a channel"
        title="A channel must keep states states, even on half of a pair"
        lede="When is a map actually a channel? It is not enough to turn every one-qubit state into a state: the map must still give a state when the qubit is entangled with another one it does not touch."
      >
        <Split>
        <Prose>
          <p>
            Any map a physical process could produce must turn states into
            states. A map that does this is called positive. Positive is not
            enough, and the transpose shows why.
          </p>
          <p>
            The transpose swaps the two corners of ρ. For a one-qubit state that
            replaces y by −y and keeps x and z, a mirror image of the Bloch
            ball. Every state lands on another state, so the transpose is
            positive.
          </p>
          <p>
            Now let the qubit be half A of Φ+, and apply the transpose to A
            only. The result is a 4 by 4 matrix with an eigenvalue of −1/2. A
            negative eigenvalue is a negative probability for some outcome, so
            the result is not a state. Real processes never do this: B could be
            on the other side of the room, and a process acting on A cannot
            break the state of the pair.
          </p>
          <p>
            A map that keeps states states even when it acts on part of a
            larger system is called completely positive. Channels are exactly
            the maps that are completely positive and keep the trace. Every map
            with Kraus operators passes, and a map passes exactly when its
            Choi matrix, the map applied to half of Φ+, has no negative
            eigenvalue.
          </p>
          <p>
            In Fig. 5, step through the maps and watch the four eigenvalue bars.
            Predict which map is the odd one out: three keep every bar at zero
            or above, and one does not.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="choi"
          label="The test of complete positivity"
          caption="Pick a map. The grid is the map applied to qubit A of Φ+ and the bars are its four eigenvalues. For doing nothing, depolarizing and damping, at any strength, every bar is zero or positive. For the transpose one bar is −0.50, below zero: the map keeps each qubit a state, but it breaks the pair."
        >
          <QcChoi />
        </Figure>

          <Takeaway>
            A channel must be completely positive: applied to half of an
            entangled pair it must still give a state. The transpose is positive
            but not completely positive, so it is not a channel.
          </Takeaway>

          <RealWorld title="A test for entanglement">
            The same calculation is a detector. If transposing one half of a
            two-qubit state gives a negative eigenvalue, the state is entangled.
            For two qubits the converse holds too, so this partial transpose
            test settles the question exactly.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="The transpose on half of Φ+"
          question="ρ of Φ+ has 1/2 at the entries (00,00), (00,11), (11,00) and (11,11). Transpose qubit A and find the eigenvalues."
          steps={[
            { do: 'Transposing A swaps A\'s digit between the row and the column. (00,00) and (11,11) stay put.', why: 'Their A digits are equal on both sides.' },
            { do: '(00,11) moves to (10,01), and (11,00) moves to (01,10).', why: 'A\'s digit, the left one, trades places.' },
            { do: 'On the states |01⟩ and |10⟩ the matrix is 0 on the diagonal and 1/2 off it, with eigenvalues +1/2 and −1/2.', why: 'The 2 by 2 matrix with 0 and 1/2 has eigenvalues ±1/2.' },
          ]}
          answer={<p>The eigenvalues are 1/2, 1/2, 1/2 and −1/2. The eigenvector for −1/2 is Ψ− = (|01⟩ − |10⟩)/√2, so the result would give Ψ− a probability of −1/2.</p>}
        />

        <SelfCheck
          question="Depolarizing at p = 1 replaces every input with I/2. What does it do to half of Φ+, and is the result a state?"
          answer="It replaces A by I/2 and leaves B alone, and B alone is I/2, so the pair becomes I/4: every eigenvalue is 1/4. That is a state, so depolarizing passes even at full strength."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-compose') && (
      <Part
        id="part-compose"
        index={6}
        eyebrow="Channels in sequence"
        title="Channels compose, and only some can make a state purer"
        lede="What do you get when one channel follows another? Two processes in a row are one process, with a Kraus operator for every pair of the originals."
      >
        <Split>
        <Prose>
          <p>
            Apply a channel with Kraus operators A<sub>j</sub>, then one with
            B<sub>k</sub>. The result is a channel whose Kraus operators are
            all the products B<sub>k</sub>A<sub>j</sub>. In Bloch terms the two
            affine maps compose: M becomes M₂M₁.
          </p>
          <p>
            For depolarizing this is easy to see. One step multiplies r by
            (1 − p₁), the next by (1 − p₂), so two steps multiply it by
            (1 − p₁)(1 − p₂). Noise adds up along a circuit this way, gate after
            gate.
          </p>
          <p>
            Purity is a different story. A unital channel never raises purity:
            it can only move a state toward the centre or keep it where it is.
            Damping is not unital. Its target is |0⟩, a pure state, so it can
            take a mixed state and make it purer. Starting from I/2, enough
            damping gives |0⟩, with purity 1.
          </p>
          <p>
            This is not a defect of the model. It is how a qubit is reset on
            real hardware: let it relax to its ground state, or speed that up
            on purpose.
          </p>
          <p>
            In Fig. 6, start from I/2 and apply damping. Watch the purity listed
            at each dot: predict whether a channel can raise it, and see that
            damping does, which no unital channel could manage.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="compose"
          label="Two channels in a row"
          caption="Pick a start state and two channels. Dot 0 is the start, dot 1 is after the first channel and dot 2 after the second, with the purity of each listed. Two depolarizing steps at 0.20 leave |+⟩ at x = 0.64, the same as one step at 0.36. Start from I/2 with damping and the purity goes up."
        >
          <QcCompose />
        </Figure>

          <Takeaway>
            Two channels in a row are one channel. Depolarizing shrinks
            multiply. Unital channels never raise purity, while damping can,
            because it pulls toward |0⟩.
          </Takeaway>

          <Trap
            claim="Two depolarizing steps at p = 0.2 are one step at p = 0.4."
            truth="The surviving fractions multiply: 0.8 × 0.8 = 0.64, which is one step at p = 0.36. Adding the probabilities counts the runs where both errors happened twice."
          />
        </Rail>
        </Split>

        <Worked
          title="Two small steps against one big one"
          question="Apply depolarizing with p = 0.2 twice to |+⟩. Which single depolarizing channel does the same? Then apply damping with p = 0.5 to I/2."
          steps={[
            { do: 'Each step multiplies r by 0.8, so after two steps r = 0.64 × (1, 0, 0).', why: 'The depolarizing rule.' },
            { do: 'One step does the same if 1 − p = 0.64, so p = 0.36.', why: 'Not 0.4: the shrinks multiply, they do not add.' },
            { do: 'Damping with p = 0.5 on I/2: z goes to 0.5 × 0 + 0.5 = 0.5.', why: 'The damping rule for z.' },
            { do: 'The purity goes from (1 + 0)/2 = 0.5 to (1 + 0.25)/2 = 0.625.', why: 'Purity is (1 + |r|²)/2.' },
          ]}
          answer={<p>Two steps at 0.2 equal one step at 0.36. Damping raised the purity of I/2 from 0.5 to 0.625, which no unital channel could do.</p>}
        />

        <SelfCheck
          question="The phase flip at p = 1/2 erases the corners of ρ. Apply it twice. What do you get?"
          answer="The same channel again. After the first application the corners are already zero, and the second has nothing left to erase. In Bloch terms the coherence factor is (1 − 2p)² = 0, the same as once."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-cloning') && (
      <Part
        id="part-cloning"
        index={7}
        eyebrow="What no channel can do"
        title="No channel copies an unknown state"
        lede="Why can you not photocopy a qubit? A copier would break quantum cryptography and let you measure a state as precisely as you like, and linearity forbids it."
      >
        <Split>
        <Prose>
          <p>
            A copier would take an unknown |ψ⟩ and a blank qubit in |0⟩ and
            return |ψ⟩|ψ⟩. A CNOT from the input onto the blank does this for
            two states: |0⟩|0⟩ → |0⟩|0⟩ and |1⟩|0⟩ → |1⟩|1⟩.
          </p>
          <p>
            Now give it |+⟩ = (|0⟩ + |1⟩)/√2. Every channel is linear, so it
            must treat each part of the superposition as it treated |0⟩ and |1⟩:
          </p>
          <MathText value="\tfrac{1}{\sqrt 2}\big(|0\rangle + |1\rangle\big)|0\rangle \;\mapsto\; \tfrac{1}{\sqrt 2}\big(|00\rangle + |11\rangle\big) \;\neq\; |{+}\rangle|{+}\rangle" display />
          <p>
            The output is Φ+, an entangled pair, and each of its halves is I/2.
            Two true copies would be |+⟩|+⟩, a product of pure states. The
            argument does not depend on the CNOT: any linear map that copies
            |0⟩ and |1⟩ sends their superposition to Φ+. So no channel copies
            every state. This is the no-cloning theorem.
          </p>
          <p>
            To measure how good a copy is, use its score ⟨ψ|ρ<sub>copy</sub>|ψ⟩:
            the probability that the copy passes a test for |ψ⟩. The next
            lesson calls this number the fidelity. For the CNOT copier the
            score is 1 for |0⟩ and |1⟩ and falls to 1/2 for |+⟩, no better than
            a random guess.
          </p>
          <p>
            In Fig. 7, move the θ slider from a pole toward the equator and
            watch the copy score fall. Predict whether any angle but the two
            poles gives a perfect copy: none does.
          </p>
        </Prose>

        <Rail>
        <Figure
          id="clone"
          label="The best a CNOT can copy"
          caption="Move the θ slider for cos(θ/2)|0⟩ + sin(θ/2)|1⟩. The large grid is the original and the copy after the CNOT. The small grids compare what a true copy would be with the copy you get. The curve is the copy score, (1 + cos²θ)/2: 1 at θ = 0° and 180°, and 1/2 at θ = 90°."
        >
          <QcClone />
        </Figure>

          <Takeaway>
            No channel copies an unknown quantum state. A copier that works on
            |0⟩ and |1⟩ turns their superpositions into entangled pairs.
          </Takeaway>

          <RealWorld title="Why this matters">
            Quantum key distribution relies on it: an eavesdropper cannot copy
            the qubits in flight and measure the copies later. And it is why{' '}
            <LessonLink id="quantum_teleportation" /> must destroy the original
            to move a state.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Scoring the copy of |+⟩"
          question="Run the CNOT copier on |+⟩. What is the copy, and what is its score?"
          steps={[
            { do: 'The pair after the CNOT is Φ+.', why: 'Linearity, as above.' },
            { do: 'The copy is the partial trace over the original: I/2.', why: 'Each half of Φ+ is I/2, from the density matrices lesson.' },
            { do: 'Score: ⟨+|(I/2)|+⟩ = 1/2.', why: 'I/2 gives every state probability one half.' },
          ]}
          answer={<p>The copy scores 1/2. The best possible universal copier, which is not a CNOT, scores 5/6 for every input, still short of 1.</p>}
        />

        <SelfCheck
          question="Copying known states is easy: if you know the state is |+⟩, just prepare another |+⟩. Why does that not break the theorem?"
          answer="The theorem is about one channel that works for every input. Preparing |+⟩ from scratch is a different machine for each known state. Copying |0⟩ and |1⟩ together with one machine is also possible, because they are orthogonal. What fails is one machine for a set of states that includes non-orthogonal ones."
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
            A channel ρ → Σ K ρ K† describes every physical process. It comes
            from a unitary on a larger system, it must be completely positive,
            and it cannot copy an unknown state.
          </Takeaway>

          <SelfCheck
            question="In one sentence: why is the transpose not a channel, although it turns every qubit state into a state?"
            answer="Because applied to one half of an entangled pair it gives a matrix with a negative eigenvalue, and a real process acting on one qubit can never break the state of a pair."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below applies channels in sequence to a qubit you choose and tests maps on half of a pair. The next lesson, <LessonLink id="distance_measures" />, measures how far apart two states are and proves that no channel can push them further apart.</>}
        settled={[
          'Apply a channel from its Kraus operators and check completeness.',
          'Write a qubit channel as r → M r + c and draw its ellipsoid.',
          'Build a channel from a unitary on the qubit and its environment, and read off its complementary channel.',
          'Recognise two Kraus sets that are the same channel.',
          'Test a map for complete positivity on half of Φ+.',
          'Prove no-cloning from linearity.',
        ]}
        deferred={[
          {
            k: 'Distance and fidelity',
            v: 'The copy score was used here as a probability. The next lesson defines fidelity properly, together with the trace distance, which says how well any experiment can tell two states apart.',
          },
          {
            k: 'How much a channel destroys',
            v: <>Entropy measures how mixed a state is and how much information a channel loses. That comes two lessons on, in <LessonLink id="quantum_entropy" />, and <LessonLink id="quantum_channel_capacity" /> uses the complementary channel to count what a channel can still carry.</>,
          },
          {
            k: 'Undoing a channel',
            v: <>Some channels can be reversed on part of the state space. That is what <LessonLink id="quantum_error_correction" /> does: it picks a subspace on which the likely Kraus operators can be told apart and undone.</>,
          },
          {
            k: 'Further reading',
            v: 'Nielsen and Chuang, Quantum Computation and Quantum Information, Sections 8.2 (the operator-sum form, the environment picture, freedom in the Kraus operators) and 8.3 (the standard qubit channels). Wilde, Quantum Information Theory, on Choi, Stinespring and complementary channels. Manenti and Motta, Quantum Information Science, on open systems and noise.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
