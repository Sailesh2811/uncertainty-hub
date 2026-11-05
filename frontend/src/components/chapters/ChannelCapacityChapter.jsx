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
import CapBsc from './figures/CapBsc.jsx'
import CapHolevo from './figures/CapHolevo.jsx'
import CapClassical from './figures/CapClassical.jsx'
import CapErasure from './figures/CapErasure.jsx'
import CapQuantum from './figures/CapQuantum.jsx'
import CapThree from './figures/CapThree.jsx'
import CapLoss from './figures/CapLoss.jsx'
import './chapters.css'

/**
 * Quantum Channel Capacity, the last lesson of QTM 04, Classical and Quantum
 * Information Theory (AICTE syllabus line: "Quantum channel capacity").
 *
 * Follows Nielsen and Chuang, Sections 12.3 (the Holevo bound and the HSW
 * theorem) and 12.4 to 12.5 (coherent information and quantum capacity),
 * Wilde, Quantum Information Theory (the chapters on classical
 * communication, entanglement-assisted communication and quantum
 * communication), and Bennett, Shor, Smolin and Thapliyal (2002) for the
 * entanglement-assisted capacity. The Holevo bound is proved in
 * quantum_entropy and the channels are taught in quantum_channels; this
 * chapter links to them and asks what rate each channel allows.
 *
 * Eight parts on four pages:
 *
 *  - 01 classical capacity C = max I(X:Y); the BSC, 1 − h(f).
 *  - 02 classical bits through a quantum channel: χ and the HSW theorem.
 *  - 03 χ for dephasing, erasure, depolarising and amplitude damping.
 *  - 04 sending qubits: coherent information, the erasure example.
 *  - 05 quantum capacity: degradable channels, the no-cloning zero, the
 *       depolarising gap.
 *  - 06 entanglement-assisted and private capacity.
 *  - 07 loss, the repeaterless bound, and why repeaters exist.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/info/capacity.js; the chapter test pins the
 * worked examples against it.
 */

const FIGURES = ['bsc', 'holevo', 'classical', 'erasure', 'quantum', 'three', 'loss']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="channel_coding" /> (capacity as the best mutual information), <LessonLink id="quantum_entropy" /> (von Neumann entropy and the Holevo quantity) and <LessonLink id="quantum_channels" /> (Kraus operators and the environment picture).</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'The capacity of a channel is the best rate of reliable communication, in bits per use. Classically it is the best mutual information, C = max I(X:Y).', rests: 'A binary symmetric channel flipping with f = 0.1 has C = 1 − h(0.1) = 0.531 (Fig. 1).' },
  { claim: 'With product inputs, a quantum channel carries classical bits at χ, the best Holevo quantity of its outputs (the HSW theorem).', rests: 'Depolarising p = 0.2: χ = 1 − h(0.1) = 0.531 from |0⟩ and |1⟩; |0⟩ and |+⟩ give only 0.286 (Fig. 2).' },
  { claim: 'Dephasing keeps a full classical bit, erasure keeps 1 − ε, depolarising 1 − h(p/2). Amplitude damping has no neat formula, and the best code is not the basis.', rests: 'γ = 0.5: χ = 0.472 from two states at ±78.9°, against 0.311 from |0⟩ and |1⟩ (Fig. 3).' },
  { claim: 'Qubits are sent at a rate set by the coherent information Ic = S(B) − S(E), what Bob holds minus what the environment holds.', rests: 'Erasure ε = 0.25: S(B) = 1.561, S(E) = 1.061, Ic = 0.5 = 1 − 2ε (Fig. 4).' },
  { claim: 'For a degradable channel Q is the one-use coherent information. A channel that leaves the environment as well off as Bob has Q = 0, by no-cloning.', rests: 'Dephasing p = 0.1: Q = 0.531. Amplitude damping γ = 0.2: 0.506, and 0 from γ = ½. Erasure 0 from ε = ½, depolarising from p = 1/3 (Fig. 5).' },
  { claim: 'Shared entanglement raises the classical capacity to CE = max I(A:B), 2 bits for a perfect qubit, and CE ≥ C ≥ Q.', rests: 'Depolarising p = 0.2: CE = 1.152, C = 0.531, Q at least 0.152 (Fig. 6).' },
  { claim: 'A lossy line with transmission η carries at most −log₂(1 − η) bits or qubits per use without repeaters, about 1.44 η.', rests: '0.2 dB/km: 0.0145 at 100 km, 1.44 × 10⁻⁶ at 300 km (Fig. 7).' },
]

export default function ChannelCapacityChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('quantum_channel_capacity', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="quantum_channel_capacity"
        title="Quantum Channel Capacity"
        lede="Every link loses something: a fibre loses photons, a qubit loses phase. Capacity is the question of how fast you can still send through it without error, using clever codes. A quantum channel has several answers, because it can carry ordinary bits, qubits, or bits helped by entanglement. This lesson computes each one for four channels and ends on what loss in fibre allows."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>State what a capacity is, and compute it for a binary symmetric channel.</li>
            <li>Compute the Holevo quantity χ of a channel&apos;s outputs and say what the HSW theorem promises.</li>
            <li>Give χ for dephasing, erasure and depolarising channels.</li>
            <li>Compute the coherent information S(B) − S(E) and say why it sets the rate for qubits.</li>
            <li>Find Q for a degradable channel, and use no-cloning to show when Q is zero.</li>
            <li>Compare C, Q and the entanglement-assisted C<sub>E</sub> for one channel.</li>
            <li>Compute the repeaterless bound for a fibre of given length.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-classical-capacity') && (
      <Part
        id="part-classical-capacity"
        index={1}
        eyebrow="Capacity"
        title="The best rate a noisy channel allows"
        lede="How fast can you send through a noisy channel with errors as rare as you like? That rate is the capacity, in bits per use. Below it codes succeed; above it none can."
      >
        <Split>
        <Prose>
          <p>
            A channel is anything that takes an input and gives a possibly
            changed output: a wire, a fibre, a qubit left idle. A use of the
            channel is one input sent through it. The capacity is the largest
            rate, in bits per use, at which information can be sent with an
            error probability that goes to zero as the code gets longer.
          </p>
          <p>
            The <LessonLink id="channel_coding" /> lesson proved Shannon&apos;s
            answer for a classical channel. Send input X, receive output Y,
            and choose the input distribution well:
          </p>
          <MathText value="C \;=\; \max_{p(x)} I(X{:}Y)" display />
          <p>
            Here I(X:Y) is the mutual information, the number of bits Y
            reveals about X. The binary symmetric channel flips each bit with
            probability f. Its capacity is reached with fair inputs:
          </p>
          <MathText value="C_{\text{BSC}} \;=\; 1 - h(f), \qquad h(f) = -f\log_2 f - (1 - f)\log_2(1 - f)" display />
          <p>
            The function h is the binary entropy. Every capacity in this
            lesson has the same shape: a perfect channel gives a whole unit,
            and the noise subtracts an entropy.
          </p>
          <p>
            Drag f in Fig. 1 and watch C fall from 1 at f = 0 to 0 at f = ½,
            then climb again. Before you pass ½, predict whether a channel
            that flips almost every bit is useless or not.
          </p>
        </Prose>

        <Figure
          id="bsc"
          label="Capacity of a binary symmetric channel"
          caption="The curve is C = 1 − h(f) against the flip probability f. Drag f. At f = 0.1 the capacity is 0.531 bits per use. At f = ½ it is 0: the output is independent of the input. Past ½ it rises again, because a channel that nearly always flips can be read with the labels swapped."
        >
          <CapBsc />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A channel that flips one bit in ten"
          question="A binary symmetric channel flips with f = 0.1. Find its capacity, and the mutual information if the inputs are 1 with probability 0.3 instead of ½."
          steps={[
            { do: 'h(0.1) = −0.1 log₂ 0.1 − 0.9 log₂ 0.9 = 0.469.', why: 'The binary entropy of the noise.' },
            { do: 'C = 1 − 0.469 = 0.531 bits per use.', why: 'Fair inputs make the output fair, H(Y) = 1.' },
            { do: 'With P(1) = 0.3, P(Y = 1) = 0.3 × 0.9 + 0.7 × 0.1 = 0.34, so I = h(0.34) − h(0.1) = 0.456.', why: 'I(X:Y) = H(Y) − H(Y|X), and H(Y|X) = h(f) for every input.' },
          ]}
          answer={<p>The capacity is 0.531 bits per use. Biased inputs give only 0.456: the maximum in the formula matters.</p>}
        />

        <Rail>
          <Takeaway>
            Capacity is the best error-free rate, in bits per use. For a
            classical channel C = max I(X:Y); a channel flipping with f has
            C = 1 − h(f).
          </Takeaway>

          <Trap
            claim="A channel with 10% errors carries 0.9 bits per use."
            truth="The receiver does not know which bits flipped. Locating the errors costs h(0.1) = 0.469 bits, so only 0.531 remain."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="What is the capacity of a binary symmetric channel with f = 0.9?"
          answer="h(0.9) = h(0.1) = 0.469, so C = 0.531, the same as f = 0.1. The receiver flips every bit back and is left with 10% errors."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-holevo') && (
      <Part
        id="part-holevo"
        index={2}
        eyebrow="Classical bits, quantum channel"
        title="The Holevo quantity of a channel's outputs"
        lede="A qubit holds a continuum of states, so how many classical bits can Alice push through a quantum channel? The Holevo quantity of what arrives sets the ceiling."
      >
        <Split>
        <Prose>
          <p>
            Alice sends symbol x as a state ρ<sub>x</sub>, with probability
            p<sub>x</sub>. The list of pairs (p<sub>x</sub>, ρ<sub>x</sub>) is
            called an ensemble. The channel N turns each ρ<sub>x</sub> into
            N(ρ<sub>x</sub>), and Bob measures. The{' '}
            <LessonLink id="quantum_entropy" /> lesson proved that Bob can
            learn at most the Holevo quantity of what he receives:
          </p>
          <MathText value="\chi \;=\; S\!\Big(\sum_x p_x\, N(\rho_x)\Big) \;-\; \sum_x p_x\, S\big(N(\rho_x)\big)" display />
          <p>
            S is the von Neumann entropy. The first term is how mixed the
            average output is; the second is how mixed each output is on its
            own. Distinct, nearly pure outputs give a large χ.
          </p>
          <p>
            One use gives at most χ, but long codes do better than one use
            at a time. The Holevo, Schumacher and Westmoreland (HSW) theorem
            says the rate χ is achievable when Alice sends a product of states
            and Bob measures many outputs together. The best χ over
            ensembles is the product-state capacity, written χ(N).
          </p>
          <p>
            Could entangled inputs across many uses do better still? For
            some channels, yes: Hastings showed in 2009 that χ is not always
            additive. The full classical capacity is then a limit over n
            uses at once, C = lim χ(N<sup>⊗n</sup>)/n. For every channel in
            this lesson except amplitude damping, C = χ(N) is proved.
          </p>
          <p>
            Drag θ in Fig. 2 and watch χ grow as the two outputs swing apart;
            at θ = 90°, the states |0⟩ and |+⟩, it reads 0.286. Predict which
            angle makes the outputs easiest for Bob to tell apart.
          </p>
        </Prose>

        <Figure
          id="holevo"
          label="χ of a two-state code through a depolarising channel"
          caption="Alice sends |0⟩ or a second state at angle θ, each half the time. Open circles are the inputs; filled ones are the outputs, pulled in to the dashed circle by the channel. The dot between them is the average output. Drag θ. At p = 0.2 and θ = 90° (|0⟩ and |+⟩), χ = 0.286. At θ = 180° (|0⟩ and |1⟩) the outputs are as far apart as possible and the average is at the centre: χ = 0.531, the best."
        >
          <CapHolevo />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Bits through a depolarising channel"
          question="A depolarising channel with p = 0.2 replaces the qubit with I/2 a fifth of the time. Alice sends |0⟩ or |1⟩ with equal odds. Find χ."
          steps={[
            { do: 'Each output has Bloch length 1 − p = 0.8, so eigenvalues 0.9 and 0.1.', why: 'Eigenvalues of a qubit state are (1 ± r)/2.' },
            { do: 'S of each output = h(0.1) = 0.469.', why: 'Entropy of a qubit with eigenvalues 0.9 and 0.1.' },
            { do: 'The average output is I/2, with S = 1.', why: 'The two outputs point in opposite directions.' },
            { do: 'χ = 1 − 0.469 = 0.531.', why: 'The definition of χ.' },
          ]}
          answer={<p>χ = 0.531 bits per use. It equals the binary symmetric channel with f = 0.1: reading the output in the |0⟩, |1⟩ basis flips with probability p/2.</p>}
        />

        <Rail>
          <Takeaway>
            χ = S(average output) − average S(output). The HSW theorem: χ is
            achievable with product inputs, and the best χ is the
            product-state capacity.
          </Takeaway>

          <Trap
            claim="A qubit holds a continuum of states, so a quantum channel can carry many bits per use."
            truth="Bob must tell the outputs apart. The Holevo quantity of a qubit is at most 1, so a single qubit carries at most one classical bit per use without shared entanglement."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Alice uses |0⟩ and |1⟩ through the depolarising channel at p = 1. What is χ?"
          answer="Every output is I/2, with S = 1, and the average is I/2 too. χ = 1 − 1 = 0: nothing gets through."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-classical-examples') && (
      <Part
        id="part-classical-examples"
        index={3}
        eyebrow="Four channels"
        title="How many bits each channel carries"
        lede="Does every channel cost the same, and is the obvious basis always the best code? Three channels have a one-line formula; the fourth, amplitude damping, does not."
      >
        <Split>
        <Prose>
          <p>
            The four channels follow the{' '}
            <LessonLink id="quantum_channels" /> lesson. Dephasing applies Z
            with probability p. Depolarising replaces the state with I/2 with
            probability p. Erasure loses the qubit with probability ε and
            tells Bob so. Amplitude damping takes |1⟩ to |0⟩ with probability
            γ.
          </p>
          <ul>
            <li>
              <b>Dephasing:</b> χ = 1. Z leaves |0⟩ and |1⟩ unchanged, so a
              bit written in that basis passes untouched.
            </li>
            <li>
              <b>Erasure:</b> χ = 1 − ε. A fraction ε of uses deliver
              nothing, and Bob knows which.
            </li>
            <li>
              <b>Depolarising:</b> χ = 1 − h(p/2), from the worked example.
            </li>
            <li>
              <b>Amplitude damping:</b> no closed form. |1⟩ decays towards
              |0⟩, so |0⟩ and |1⟩ arrive closer together than two states
              tilted away from the poles. The figure and the lab find the
              best pair by search.
            </li>
          </ul>
          <p>
            For the first three, the classical capacity C equals χ: dephasing
            and depolarising are unital channels (they send I/2 to I/2), for
            which King proved additivity in 2002, and erasure is additive
            directly. For amplitude damping, χ is the product-state rate.
          </p>
          <p>
            Drag the strength to 0.5 in Fig. 3 and read the four curves:
            dephasing 1, erasure 0.5, depolarising 0.189, amplitude damping
            0.472. Predict which channel keeps the most as the noise climbs.
          </p>
        </Prose>

        <Figure
          id="classical"
          label="Classical capacity of four channels"
          caption="χ against the channel strength p, ε or γ. The flat line at 1 is dephasing; the straight line 1 − ε is erasure; the curve 1 − h(p/2) is depolarising; the lowest curve is amplitude damping. Drag the strength. At 0.5 the four are 1, 0.5, 0.189 and 0.472."
        >
          <CapClassical />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The best code for a decaying qubit"
          question="Amplitude damping with γ = 0.5. Compare χ for |0⟩ and |1⟩ with χ for the best pair of states."
          steps={[
            { do: '|0⟩ stays |0⟩. |1⟩ becomes the mixture ½|0⟩⟨0| + ½|1⟩⟨1|, with S = 1.', why: 'Half the excitations decay.' },
            { do: 'The average output has P(1) = 0.25, so S = h(0.25) = 0.811, and χ = 0.811 − ½ × 1 = 0.311.', why: 'χ = S(average) − average S.' },
            { do: 'The search gives two states at ±78.9° from |0⟩ on the x-z circle, each used half the time: χ = 0.472.', why: 'Tilting the states keeps the outputs purer and further apart.' },
          ]}
          answer={<p>The basis code gives 0.311 bits per use and the best pair 0.472. For amplitude damping, the natural basis is not the best code.</p>}
        />

        <Rail>
          <Takeaway>
            Dephasing: χ = 1. Erasure: 1 − ε. Depolarising: 1 − h(p/2).
            Amplitude damping: found by search, 0.472 at γ = 0.5.
          </Takeaway>

          <Trap
            claim="Dephasing destroys quantum information, so it must cost classical bits too."
            truth="Dephasing scrambles the phase between |0⟩ and |1⟩ but not which one was sent. A bit stored in that basis passes intact: χ = 1 at any p."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="An erasure channel loses 30% of the qubits. How many bits per use can it carry?"
          answer="χ = 1 − ε = 0.7 bits per use. Bob knows which uses were lost, so only those are wasted."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-coherent-information') && (
      <Part
        id="part-coherent-information"
        index={4}
        eyebrow="Sending qubits"
        title="Coherent information sets the qubit rate"
        lede="Sending a qubit is not sending a bit, so what sets its rate? The answer is how much more Bob holds than the environment does."
      >
        <Split>
        <Prose>
          <p>
            Sending quantum information means Bob ends up with the state
            Alice sent, whatever it was. A clean test: Alice sends half of an
            entangled pair through the channel and keeps the other half as a
            reference. If Bob ends up maximally entangled with the reference,
            any qubit could have been sent, by teleportation.
          </p>
          <p>
            The <LessonLink id="quantum_channels" /> lesson showed that every
            channel is a unitary on the qubit and an environment E, followed
            by forgetting E. The coherent information compares Bob&apos;s
            output B with the environment E:
          </p>
          <MathText value="I_c(\rho, N) \;=\; S(B) - S(E)" display />
          <p>
            Here ρ is the input state, and both entropies are taken after the
            channel. When E learns nothing, I<sub>c</sub> = S(ρ). When E
            learns more than B holds, I<sub>c</sub> is negative.
          </p>
          <p>
            The quantum capacity Q is the best rate, in qubits per use. The
            Lloyd, Shor and Devetak (LSD) theorem gives it as a limit over n
            uses:
          </p>
          <MathText value="Q \;=\; \lim_{n\to\infty} \frac{1}{n} \max_{\rho} I_c\big(\rho, N^{\otimes n}\big)" display />
          <p>
            One use gives the lower bound Q<sub>1</sub> = max I<sub>c</sub>.{' '}
            The erasure channel is a clean example. With probability ε the
            qubit goes to E and Bob receives a flag. Feed it half of a Bell
            pair, so S(ρ) = 1.
          </p>
          <p>
            Drag ε in Fig. 4 and watch S(B) and S(E) climb together while
            their gap Ic shrinks; at ε = 0.25 they read 1.561 and 1.061.
            Predict the ε where the two entropy curves meet.
          </p>
        </Prose>

        <Figure
          id="erasure"
          label="Coherent information of the erasure channel"
          caption="The input is half of a Bell pair. The solid curve is S(B), Bob's entropy; the dashed curve is S(E), the environment's; the third curve is their difference, Ic = 1 − 2ε. Drag ε. At 0.25, S(B) = 1.561 and S(E) = 1.061, so Ic = 0.5. At ε = ½ the two entropy curves meet and Ic = 0."
        >
          <CapErasure />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Coherent information of the erasure channel"
          question="Erasure with ε = 0.25, fed half of a Bell pair. Find S(B), S(E) and Ic."
          steps={[
            { do: 'Bob holds the qubit (probability 0.75) or the flag (0.25). S(B) = h(0.25) + 0.75 × 1 = 0.811 + 0.75 = 1.561.', why: 'Which case happened costs h(ε); the qubit adds its own entropy, 1, when it arrives.' },
            { do: 'The environment holds the qubit a quarter of the time: S(E) = 0.811 + 0.25 × 1 = 1.061.', why: 'The same split, the other way round.' },
            { do: 'Ic = 1.561 − 1.061 = 0.5 = 1 − 2ε.', why: 'The h(ε) terms cancel.' },
          ]}
          answer={<p>I<sub>c</sub> = 0.5 qubits per use, and for the erasure channel this is Q exactly: Q = 1 − 2ε.</p>}
        />

        <Rail>
          <Takeaway>
            Coherent information is Ic = S(B) − S(E). Q is the best Ic per
            use over many uses; for erasure it is 1 − 2ε.
          </Takeaway>

          <Trap
            claim="Erasure loses a quarter of the qubits, so it carries 0.75 qubits per use."
            truth="The lost quarter is not only missing; it is held by the environment. Each lost qubit cancels one that arrived, so the rate is 1 − 2ε = 0.5."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="For the erasure channel, what is Ic at ε = 0.6, and what does the sign mean?"
          answer="1 − 2 × 0.6 = −0.2. Negative: the environment holds more of the reference's partner than Bob does. Q is zero, since Bob can always send nothing."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-quantum-capacity') && (
      <Part
        id="part-quantum-capacity"
        index={5}
        eyebrow="Quantum capacity"
        title="When quantum capacity is one use, or zero"
        lede="When does one use of a channel tell you its whole quantum capacity, and when does no-cloning force that capacity to zero? Between them is a gap nobody has closed."
      >
        <Split>
        <Prose>
          <p>
            A channel is degradable when Bob can turn his output into the
            environment&apos;s by applying another channel himself. Then E
            never knows anything Bob could not reconstruct, the coherent
            information adds up over uses, and Q = Q<sub>1</sub>. Three of the
            four channels are degradable where Q is positive:
          </p>
          <ul>
            <li><b>Dephasing:</b> Q = 1 − h(p).</li>
            <li><b>Erasure:</b> Q = 1 − 2ε.</li>
            <li>
              <b>Amplitude damping:</b> Q = max over q of
              h((1 − γ)q) − h(γq), where q is the input&apos;s population in
              |1⟩. It is zero from γ = ½.
            </li>
          </ul>
          <p>
            The zero has a clean reason. If the environment receives a copy
            as good as Bob&apos;s, then any code that let Bob recover the
            qubit would let the environment recover it too. That would be
            two copies of an unknown state, which no-cloning forbids. So
            Q = 0. Erasure at ε ≥ ½ and amplitude damping at γ ≥ ½ are such
            channels.
          </p>
          <p>
            The depolarising channel is not degradable, and its Q is not
            known. The one-use bound (the hashing bound) is
            1 − H(1 − 3p/4, p/4, p/4, p/4), which reaches zero near
            p = 0.252. The best quantum cloner makes two copies whose Bloch
            vectors are shrunk to 2/3; a channel that shrinks by 1 − p ≤ 2/3
            could be cloned, so Q = 0 for p ≥ 1/3. Between 0.252 and 1/3, Q
            is open, and codes over many uses are known to beat the hashing
            bound slightly.
          </p>
          <p>
            Drag the strength in Fig. 5 and watch each Q curve reach zero:
            amplitude damping at γ = ½, erasure at ε = ½. The depolarising
            curve is dashed because it is a lower bound, not the answer.
            Predict which channel&apos;s Q dies first.
          </p>
        </Prose>

        <Figure
          id="quantum"
          label="Quantum capacity of four channels"
          caption="Q against strength. The curve 1 − h(p) is dephasing, drawn to p = ½; the straight line 1 − 2ε is erasure; the curve reaching zero at γ = ½ is amplitude damping; the dashed curve is the hashing bound for depolarising, a lower bound only. The shaded band, from 0.252 to 1/3, is where the depolarising Q is unknown; from 1/3 it is exactly zero."
        >
          <CapQuantum />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Quantum capacity of a damped qubit"
          question="Amplitude damping with γ = 0.2. Find Q and the input population that reaches it, and compare with dephasing at p = 0.1."
          steps={[
            { do: 'Write Ic(q) = h(0.8 q) − h(0.2 q) for an input with population q in |1⟩.', why: 'Bob keeps the excitation with probability 1 − γ; the environment gets it with probability γ.' },
            { do: 'The maximum is at q = 0.449, with Q = 0.506 qubits per use.', why: 'The figure and the lab maximise over q.' },
            { do: 'Dephasing at p = 0.1: Q = 1 − h(0.1) = 0.531.', why: 'The phase flip costs h(p) of the qubit.' },
          ]}
          answer={<p>Q = 0.506 for amplitude damping at γ = 0.2, from an input slightly below half excited, since the excited state is the one that decays.</p>}
        />

        <Rail>
          <Takeaway>
            Degradable: Q = max Ic for one use. If the environment can do as
            well as Bob, Q = 0 by no-cloning. Depolarising Q is open between
            p = 0.252 and 1/3.
          </Takeaway>

          <RealWorld title="Why error correction has a threshold">
            The <LessonLink id="quantum_error_correction" /> lesson corrects
            errors with codes over many qubits. Capacity is the limit those
            codes approach: no code sends qubits through a depolarising
            channel at p = 1/3.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why is the quantum capacity of the erasure channel exactly zero at ε = 0.5?"
          answer="Bob and the environment each get the qubit half the time: their positions are the same. Any code Bob could decode, the environment could decode too, which would clone the state."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-assisted') && (
      <Part
        id="part-assisted"
        index={6}
        eyebrow="Entanglement and secrecy"
        title="Capacity with entanglement, and in secret"
        lede="If Alice and Bob already share entangled pairs, how much more can the same noisy channel carry? And if they want secrecy, a third capacity applies."
      >
        <Split>
        <Prose>
          <p>
            In <LessonLink id="superdense_coding" />, one perfect qubit and
            one shared Bell pair carry two classical bits. The
            entanglement-assisted capacity extends this to noisy channels.
            Bennett, Shor, Smolin and Thapliyal proved in 2002 that it is a
            one-use formula:
          </p>
          <MathText value="C_E \;=\; \max_{\rho} I(A{:}B)" display />
          <p>
            Here A is the reference Alice keeps and B is the channel&apos;s
            output, starting from a pure entangled state of the two. For a
            perfect qubit I(A:B) = 2. For the depolarising channel it is
            2 − H(1 − 3p/4, p/4, p/4, p/4); for erasure, 2(1 − ε).
          </p>
          <p>
            There is no regularisation and no open gap: C<sub>E</sub> is
            known for every channel. The ordering is always
            C<sub>E</sub> ≥ C ≥ Q, since any code for qubits can carry bits,
            and any code for bits works with entanglement on hand.
          </p>
          <p>
            The private capacity P counts secret bits, those the environment
            learns nothing about. It sits between Q and C, and it is the
            capacity that <LessonLink id="quantum_key_distribution" /> aims
            at. For a degradable channel, P = Q.
          </p>
          <p>
            Pick the depolarising channel in Fig. 6 and drag to p = 0.2: the
            three curves read CE 1.152, C 0.531, Q at least 0.152. Predict
            whether shared entanglement helps more or less as the noise grows.
          </p>
        </Prose>

        <Figure
          id="three"
          label="Three capacities of one channel"
          caption="Pick a channel and drag its strength. The top curve is CE, the middle is C, and the lowest is Q (dashed for depolarising, where it is only a lower bound). At depolarising p = 0.2 they are 1.152, 0.531 and at least 0.152. Each curve starts at its noiseless value: 2, 1 and 1."
        >
          <CapThree />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Three numbers for one channel"
          question="For the depolarising channel at p = 0.2, find CE, C and the hashing bound on Q."
          steps={[
            { do: 'Pauli probabilities: 1 − 3p/4 = 0.85 and p/4 = 0.05 three times. Their entropy is 0.848.', why: 'The depolarising channel applies X, Y or Z each with probability p/4.' },
            { do: 'CE = 2 − 0.848 = 1.152.', why: 'A maximally entangled input; the noise costs the entropy of the Pauli errors.' },
            { do: 'C = 1 − h(0.1) = 0.531.', why: 'Part 02.' },
            { do: 'Q ≥ 1 − 0.848 = 0.152.', why: 'The hashing bound: the same entropy, from one unit instead of two.' },
          ]}
          answer={<p>1.152 ≥ 0.531 ≥ 0.152. Shared entanglement more than doubles the classical rate of this channel.</p>}
        />

        <Rail>
          <Takeaway>
            CE = max I(A:B), one letter and exact. CE ≥ C ≥ Q. A perfect
            qubit gives 2, 1 and 1.
          </Takeaway>

          <Trap
            claim="Superdense coding sends two bits through one qubit, so entanglement doubles every capacity."
            truth="It doubles only the perfect channel. For depolarising at p = 0.2 the ratio CE/C is 1.152/0.531 = 2.17; for dephasing at p = 0.1 it is 1.531/1."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="An erasure channel has ε = 0.25. Give CE, C and Q."
          answer="CE = 2(1 − 0.25) = 1.5, C = 0.75, Q = 0.5. The ordering CE ≥ C ≥ Q holds."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-loss') && (
      <Part
        id="part-loss"
        index={7}
        eyebrow="Networks"
        title="Loss in fibre, and the bound to beat"
        lede="A fibre loses photons exponentially with its length, so how fast can a direct link still send without a repeater? The bound is simple, and it falls just as fast."
      >
        <Split>
        <Prose>
          <p>
            A lossy line passes each photon with probability η, the
            transmission. Telecom fibre loses 0.2 dB per km, so
            η = 10<sup>−0.02 L</sup> for a length L in km. That is a factor
            of ten every 50 km.
          </p>
          <p>
            Pirandola, Laurenza, Ottaviani and Banchi proved in 2017 that a
            pure-loss channel carries at most
          </p>
          <MathText value="-\log_2(1 - \eta) \;\approx\; 1.44\,\eta \quad (\eta \ll 1)" display />
          <p>
            qubits, entangled pairs or secret bits per use, even with
            unlimited classical communication in both directions. It is
            called the repeaterless bound, or the PLOB bound after its
            authors.
          </p>
          <p>
            At 100 km, η = 0.01 and the bound is 0.0145 per use. At 300 km
            it is 1.44 × 10<sup>−6</sup>. A source running 10<sup>9</sup> uses
            per second could then make at most about 1,440 entangled pairs
            or key bits per second, and at 500 km about one every seven
            seconds. Only a station in the middle of the line can do better.
            That station is a quantum repeater: see{' '}
            <LessonLink id="quantum_repeaters" /> and{' '}
            <LessonLink id="quantum_networking" />.
          </p>
          <p>
            Drag the length in Fig. 7 from 100 km, where the bound is 0.0145
            per use, out to 300 km, where it is 1.44 × 10<sup>−6</sup>. Predict
            how much the bound costs you when a 100 km link is doubled to 200.
          </p>
        </Prose>

        <Figure
          id="loss"
          label="The repeaterless bound against fibre length"
          caption="The bound −log₂(1 − η) on a log scale, for fibre at 0.2 dB/km. It falls one decade every 50 km, a straight line. Drag the length. At 100 km it is 0.0145 per use; at 300 km, 1.44 × 10⁻⁶."
        >
          <CapLoss />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How far can a direct link go?"
          question="A link at 0.2 dB/km must give at least 10⁻⁴ secret bits per use. How long can it be?"
          steps={[
            { do: 'For small η, the bound is about 1.44 η. Set 1.44 η = 10⁻⁴, so η = 6.9 × 10⁻⁵.', why: 'The small-η form.' },
            { do: 'Loss in dB = −10 log₁₀ η = 41.6 dB.', why: 'The definition of decibels.' },
            { do: 'L = 41.6 / 0.2 = 208 km.', why: '0.2 dB per km.' },
          ]}
          answer={<p>About 208 km. No protocol, however clever, reaches 10⁻⁴ per use over a longer direct fibre.</p>}
        />

        <Rail>
          <Takeaway>
            Without repeaters, a line of transmission η carries at most
            −log₂(1 − η) ≈ 1.44 η per use. In fibre that is ten times less
            every 50 km.
          </Takeaway>

          <RealWorld title="Twin-field QKD">
            Twin-field QKD sends light from both ends to a station in the
            middle. Its key rate scales as √η, so it can beat the
            repeaterless bound over long fibres, as experiments since 2019
            have shown. The middle station is what makes that possible.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A direct link at 0.2 dB/km is made 50 km longer. By what factor does the repeaterless bound fall?"
          answer="η falls by 10 (10 dB), and for small η the bound is proportional to η, so it falls by a factor of 10."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={8}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
        lede="Seven claims, each next to the rule or the figure that supports it."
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
            A quantum channel has several capacities: C for bits, Q for
            qubits, CE with entanglement, P for secrets. CE is always a
            one-use formula; C and Q in general need many uses at once.
          </Takeaway>

          <SelfCheck
            question="A dephasing channel has p = 0.1. Give C, Q and CE."
            answer="C = 1, Q = 1 − h(0.1) = 0.531, CE = 2 − h(0.1) = 1.531."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here, and so does the Information Theory course. The lab below plots C, Q and C<sub>E</sub> for four channels at any strength, finds the best code for amplitude damping, and computes the repeaterless bound for a fibre of any length. The course&apos;s project, the <Link to="/projects/quantum-state-tomography" className="lesson-link">state tomography project</Link>, rebuilds a state from its measurements and predicts what a noisy device reports.</>}
        settled={[
          'Compute a classical capacity as the best mutual information.',
          'Compute χ and state the HSW theorem.',
          'Give C for dephasing, erasure and depolarising channels.',
          'Compute the coherent information S(B) − S(E).',
          'Find Q for a degradable channel, and show Q = 0 by no-cloning.',
          'Compare C, Q and CE, and compute the repeaterless bound.',
        ]}
        deferred={[
          {
            k: 'Networks and repeaters',
            v: <>The <LessonLink id="quantum_repeaters" /> and <LessonLink id="quantum_networking" /> lessons build the stations that beat the repeaterless bound, and <LessonLink id="quantum_key_distribution" /> turns private capacity into a protocol.</>,
          },
          {
            k: 'Superactivation',
            v: 'Two channels that each have Q = 0 can have Q > 0 when used together (Smith and Yard, 2008). Capacities of quantum channels are not always additive, which is why so many are still open.',
          },
          {
            k: 'Further reading',
            v: 'M. A. Nielsen and I. L. Chuang, Quantum Computation and Quantum Information, Sections 12.3 to 12.5 (the HSW theorem, coherent information, quantum channel capacity). M. M. Wilde, Quantum Information Theory, 2nd ed., the chapters on classical communication, entanglement-assisted classical communication and quantum communication. C. H. Bennett, P. W. Shor, J. A. Smolin and A. V. Thapliyal, IEEE Trans. Inf. Theory 48, 2637 (2002). S. Pirandola, R. Laurenza, C. Ottaviani and L. Banchi, Nature Communications 8, 15043 (2017). R. Manenti and M. Motta, Quantum Information Science, the material on quantum channels and their capacities.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
