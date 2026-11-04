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
import BosonFock from './figures/BosonFock.jsx'
import BosonLoss from './figures/BosonLoss.jsx'
import BosonCatWigner from './figures/BosonCatWigner.jsx'
import BosonCatParity from './figures/BosonCatParity.jsx'
import BosonBias from './figures/BosonBias.jsx'
import BosonGkp from './figures/BosonGkp.jsx'
import BosonGkpShift from './figures/BosonGkpShift.jsx'
import BosonRepetition from './figures/BosonRepetition.jsx'
import ProtocolRecap from './figures/ProtocolRecap.jsx'
import './chapters.css'

/**
 * Cat and GKP Codes, the last lesson of the Quantum Optics elective and a
 * research chapter: it completes on reading and ends on open questions. It
 * follows photonic_computing, and leans on phase_space_and_tomography (QTM 08)
 * for its Wigner conventions and on master_equation for the loss model.
 *
 * The argument:
 *  - One oscillator has infinitely many levels, so a qubit can be stored in
 *    two well-chosen states of it, and photon loss is the error to plan for.
 *  - Cat codes: superpositions of two coherent states have definite photon
 *    parity, a lost photon flips it, and in the |±α⟩ basis bit flips are
 *    exponentially rare while phase flips grow with |α|²: biased noise.
 *  - GKP codes: a grid in phase space turns small shifts into correctable
 *    errors, measured modulo √π.
 *  - Concatenation with an outer qubit code, shown with a toy repetition code.
 *
 * Every number comes from lib/quantum/bosonic.js and is pinned in
 * bosonic.test.js and in this chapter's test. Experiments are described
 * qualitatively; no experimental figure is quoted.
 */

const FIGURES = ['fock', 'loss', 'catWigner', 'parity', 'bias', 'gkp', 'shift', 'repetition']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="photonic_computing" /> and <LessonLink id="master_equation" /> from this course, and the Wigner function of <LessonLink id="phase_space_and_tomography" />. Error correction with qubits and the amplitude damping channel are recalled where they are used.</> },
  { k: 'Figures', v: '8, each computed in a truncated Fock space or on a phase-space grid' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and this field\'s open research questions' },
]

const RECAP = [
  { part: '01', claim: 'An oscillator has Fock states |n⟩; a coherent state |α⟩ has a Poisson photon number with mean |α|².', rests: <>The Fock amplitudes of |α⟩ are e<sup>−|α|²/2</sup> α<sup>n</sup>/√n! (Fig. 1). Infinitely many levels leave room to choose two that resist the main error.</> },
  { part: '02', claim: 'Photon loss is the main error, and it is stronger for states with more photons.', rests: <>The pure-loss channel: a Fock state keeps fidelity e<sup>−nκt</sup>; for one photon it is amplitude damping (Fig. 2).</> },
  { part: '03', claim: 'Cats |α⟩ ± |−α⟩ have definite parity, and a lost photon flips it.', rests: 'a|C+⟩ ∝ |C−⟩; the Wigner function at the origin is ±1/π (Figs. 3 and 4).' },
  { part: '04', claim: 'In the |±α⟩ basis, bit flips are exponentially rare in |α|² and phase flips grow in proportion to |α|².', rests: <>⟨α|−α⟩ = e<sup>−2|α|²</sup>; P(phase flip) ≈ |α|²κt (Fig. 5).</> },
  { part: '05', claim: 'GKP code words are grids of position peaks spaced 2√π, made finite by squeezing.', rests: 'Stabilisers are shifts by 2√π in x and in p, which commute (Fig. 6).' },
  { part: '06', claim: 'A shift smaller than √π/2 is measured modulo √π and undone.', rests: 'Gaussian shifts of width 0.3 cause a logical error 0.63% of the time (Fig. 7).' },
  { part: '07', claim: 'Bosonic codes are inner codes; an outer qubit code finishes the job.', rests: 'A repetition code of cats has a best |α|² where bit and phase flips balance (Fig. 8).' },
]

export default function BosonicCodesChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('bosonic_codes', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="bosonic_codes"
        title="Cat and GKP Codes"
        lede="A qubit code usually spreads one logical qubit over many physical qubits. A bosonic code stores it in one harmonic oscillator, such as a microwave cavity, using the many energy levels the oscillator already has. This chapter builds the two main families, cat codes and GKP codes, from the states of an oscillator and the error that dominates it, photon loss."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Describe Fock and coherent states, and read a photon-number distribution.</li>
            <li>Compute how well a stored state survives photon loss at rate κ.</li>
            <li>Explain why a cat state has definite photon parity and why a lost photon flips it.</li>
            <li>Say why a cat qubit has biased noise, with bit flips falling as e<sup>−2|α|²</sup>.</li>
            <li>Describe GKP code words as a grid in phase space and correct a shift modulo √π.</li>
            <li>Explain why bosonic codes are paired with an outer qubit code.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-oscillator') && (
      <Part
        id="part-oscillator"
        index={1}
        eyebrow="One oscillator"
        title="An oscillator has a ladder of levels, not two"
        lede="Fock states count photons. Coherent states are what a classical drive produces. Both live in one mode."
      >
        <Split>
        <Prose>
          <p>
            A <b>harmonic oscillator</b> is a system whose energy levels are
            equally spaced: E<sub>n</sub> = ħω(n + ½) for n = 0, 1, 2, and so
            on. A microwave resonator on a superconducting chip is one; so is
            one mode of light in an optical cavity. The level n is called the
            Fock state |n⟩, and n is the number of <b>photons</b> in the
            mode. |0⟩ is the vacuum.
          </p>
          <p>
            Two operators move along the ladder. The annihilation operator a
            removes one photon, and the creation operator a† adds one:
          </p>
          <MathText value="a\,|n\rangle = \sqrt{n}\,|n-1\rangle" display />
          <MathText value="a^\dagger |n\rangle = \sqrt{n+1}\,|n+1\rangle" display />
          <p>
            A <b>coherent state</b> |α⟩ is the state a classical drive leaves
            in the mode. It is labelled by a complex number α, and it is the
            state with a|α⟩ = α|α⟩. In Fock states it is
          </p>
          <MathText value="|\alpha\rangle = e^{-\lvert\alpha\rvert^{2}/2} \sum_{n} \frac{\alpha^n}{\sqrt{n!}}\, |n\rangle" display />
          <p>
            Squaring the amplitudes gives a <b>Poisson distribution</b> of
            photon number with mean |α|² and standard deviation |α|. A
            coherent state does not have a definite number of photons.
          </p>
          <p>
            Two coordinates describe the mode, the <b>quadratures</b> x and p,
            which play the roles of position and momentum. Here
            x = (a + a†)/√2. A coherent state with real α is a blob centred at
            x = √2α, p = 0. The vacuum has a spread of 1/√2 in each
            quadrature.
          </p>
          <p>
            Why does this help error correction? A qubit needs two states. An
            oscillator offers infinitely many, and in practice tens of levels
            are usable. That leaves room to pick two code states that the
            dominant error cannot confuse, inside one physical device. Qubit
            codes such as those in <LessonLink id="quantum_error_correction" />
            {' '}buy the same room with many separate qubits.
          </p>
        </Prose>

        <Figure
          id="fock"
          label="Photon-number distributions"
          caption="Bars are the probability of finding n photons. A Fock state |n⟩ is a single bar at n. A coherent state is a Poisson spread with mean |α|² and spread |α|: at |α|² = 4 the most likely counts are 3 and 4, each with probability 0.195. Drag |α|² and watch the spread grow as its square root."
        >
          <BosonFock />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Photon counts of a coherent state"
          question="A coherent state has |α|² = 4. What are P(0), P(4), the mean and the spread of the photon number?"
          steps={[
            { do: <>P(n) = e<sup>−4</sup> 4<sup>n</sup>/n!.</>, why: 'The squared Fock amplitudes form a Poisson distribution with mean |α|².' },
            { do: <>P(0) = e<sup>−4</sup> = 0.0183.</>, why: 'The chance of finding the mode empty.' },
            { do: <>P(4) = e<sup>−4</sup> · 256/24 = 0.195, equal to P(3).</>, why: 'For a Poisson mean of 4, the counts 3 and 4 tie.' },
            { do: 'Mean 4, spread √4 = 2.', why: 'For a Poisson distribution the variance equals the mean.' },
          ]}
          answer={<p>The mode usually holds 2 to 6 photons. A stored state of this size lives in roughly the first dozen levels, which is why a simulation can truncate the ladder at a few tens of levels; this chapter keeps 48.</p>}
        />

        <Rail>
          <Takeaway>
            An oscillator has Fock states |n⟩ with n photons. A coherent state
            |α⟩ has a Poisson photon number with mean |α|² and spread |α|.
            Its many levels can host a protected qubit in one device.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Why is a coherent state an eigenstate of a but not of the photon number?"
          answer="a|α⟩ = α|α⟩ because removing one photon from the Poisson mixture of amplitudes gives back the same state times α. The photon number has eigenstates |n⟩ with one definite n, and |α⟩ is a superposition of many n, so measuring the number gives a random result."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-loss') && (
      <Part
        id="part-loss"
        index={2}
        eyebrow="The error"
        title="Photons leak out one at a time"
        lede="In a good microwave cavity the largest error is photon loss at a rate κ. More photons means more ways to lose one."
      >
        <Split>
        <Prose>
          <p>
            A superconducting cavity, like the resonators of{' '}
            <LessonLink id="superconducting_chip" />, holds photons for a
            long time, but not forever. Each photon leaks out at a rate κ,
            independently of the others. Dephasing and heating also occur, but
            in such cavities they are usually much weaker, so <b>photon
            loss</b> is the error a bosonic code is designed against first.
          </p>
          <p>
            After a time t each photon is still there with probability
          </p>
          <MathText value="\eta = e^{-\kappa t}" display />
          <p>
            η is called the transmissivity. The loss itself acts as the
            operator a: a jump removes one photon. Averaged over when jumps
            happen, the state ρ becomes the <b>pure-loss channel</b>, with
            Kraus operators K<sub>k</sub> that remove k photons:
          </p>
          <MathText value="K_k |n\rangle = \sqrt{\tbinom{n}{k}}\; \eta^{(n-k)/2} (1-\eta)^{k/2}\, |n-k\rangle" display />
          <p>
            For a single photon this is exactly the amplitude damping channel
            of <LessonLink id="quantum_channels" />, with γ = 1 − η: |1⟩ stays
            with probability η and decays to |0⟩ with probability 1 − η.
            The <LessonLink id="master_equation" /> lesson derives this channel
            from a cavity coupled to the outside world: its Lindblad equation
            has one jump operator, √κ a.
          </p>
          <p>
            The <b>fidelity</b> of a stored pure state is the probability that
            the state after loss passes a test for the original. A Fock state
            |n⟩ survives only if no photon is lost, so its fidelity is
            η<sup>n</sup> = e<sup>−nκt</sup>. More photons decay faster. A
            coherent state is special: loss leaves it a coherent state, only
            smaller, |α√η⟩. Its fidelity is e<sup>−|α|²(1 − √η)²</sup>, which
            stays close to 1.
          </p>
        </Prose>

        <Figure
          id="loss"
          label="Fidelity of stored states under photon loss"
          caption={<>The solid curve is a Fock state |n⟩, fidelity e<sup>−nκt</sup>. The dashed curve is a coherent state with the same mean photon number n, which only shrinks under loss. Drag n: the Fock curve falls faster as n grows, because any one of n photons can leak. At κt = 0.1 and n = 4 the Fock state keeps 0.670 and the coherent state 0.991.</>}
        >
          <BosonLoss />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Storing for a tenth of a photon lifetime"
          question="A cavity stores a state for κt = 0.1. Find the fidelity of |1⟩, of |4⟩ and of a coherent state with |α|² = 4."
          steps={[
            { do: <>η = e<sup>−0.1</sup> = 0.905.</>, why: 'Each photon survives with this probability.' },
            { do: <>|1⟩: 0.905. |4⟩: 0.905<sup>4</sup> = 0.670.</>, why: 'All n photons must survive.' },
            { do: <>Coherent: √η = 0.951, (1 − 0.951)² · 4 = 0.0095, e<sup>−0.0095</sup> = 0.991.</>, why: 'The state only shrinks from α = 2 to α = 1.902.' },
          ]}
          answer={<p>0.905, 0.670 and 0.991. The coherent state looks robust, but a single coherent state is not a qubit. The next part builds a qubit from two coherent states and shows what loss does to it.</p>}
        />

        <Rail>
          <Trap
            claim="A coherent state hardly changes under loss, so storing a qubit in coherent states solves the problem."
            truth="A qubit is a superposition of two code states. Loss leaves each coherent state coherent, but it changes the relative sign of a superposition of two of them, a phase flip. Part 04 shows that rate grows with |α|²."
          />
          <Takeaway>
            Photon loss at rate κ keeps each photon with probability
            e<sup>−κt</sup>. A Fock state |n⟩ keeps fidelity e<sup>−nκt</sup>.{' '}
            For one photon, loss is amplitude damping.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Why does a Fock state with more photons lose fidelity faster, when each photon leaks at the same rate?"
          answer={<>The fidelity is the probability that no photon has leaked. With n independent photons that is η<sup>n</sup> = e<sup>−nκt</sup>, so the decay rate is nκ. The rate per photon is fixed; the number of photons that can leak is not.</>}
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-cat') && (
      <Part
        id="part-cat"
        index={3}
        eyebrow="Cat codes"
        title="Two coherent states at once, and a parity that loss flips"
        lede="A superposition of |α⟩ and |−α⟩ has only even or only odd photon numbers. A lost photon swaps the two, and the swap can be detected."
      >
        <Split>
        <Prose>
          <p>
            A <b>cat state</b> is a superposition of two coherent states on
            opposite sides of phase space:
          </p>
          <MathText value="|C_\pm\rangle \propto |\alpha\rangle \pm |{-\alpha}\rangle" display />
          <p>
            Write both in Fock states. |−α⟩ has amplitudes (−α)<sup>n</sup>,{' '}
            so its odd terms have the opposite sign. Adding the two cancels
            every odd n; subtracting cancels every even n. So |C+⟩ contains
            only even photon numbers and |C−⟩ only odd ones.
          </p>
          <p>
            The <b>photon-number parity</b> Π = (−1)<sup>a†a</sup> is +1 on
            even n and −1 on odd n. |C+⟩ has parity +1 and |C−⟩ has parity −1
            exactly.
          </p>
          <p>
            Now lose a photon. Since a|α⟩ = α|α⟩ and a|−α⟩ = −α|−α⟩,
          </p>
          <MathText value="a\,(|\alpha\rangle + |{-\alpha}\rangle) = \alpha\,(|\alpha\rangle - |{-\alpha}\rangle)" display />
          <p>
            One lost photon turns |C+⟩ into |C−⟩ and flips the parity. Parity
            can be measured without measuring the photon number itself, by
            coupling the cavity to a transmon. So a jump can be <b>detected</b>.
          </p>
          <p>
            The <b>Wigner function</b> W(x, p) is a way to draw a state on the
            x, p plane. It behaves like a probability distribution, except
            that it can go negative, which no classical distribution can. For
            any state, W at the origin is (1/π) times the parity, so a cat
            shows its parity at the centre of the picture. This chapter uses
            the conventions of <LessonLink id="phase_space_and_tomography" />,
            where the Wigner function and its negative values are taught in
            full.
          </p>
        </Prose>

        <Figure
          id="catWigner"
          label="Wigner functions of a coherent state and of two cats"
          caption="Accent is positive, grey negative. A coherent state is one blob at x = √2α. A cat is two blobs plus stripes between them; the stripes are the interference that makes it a superposition and not a mixture. At the origin the even cat reads +1/π = 0.318 and the odd cat −0.318. Switch between the cats and watch the centre change sign."
        >
          <BosonCatWigner />
        </Figure>
        </Split>

        <Split>
        <Prose>
          <p>
            A two-component cat cannot correct its own loss: |C+⟩ and |C−⟩
            are both code states, so a jump from one to the other is a logical
            error. The fix uses four coherent states. The{' '}
            <b>four-component cat</b> code keeps only n ≡ 0 (mod 4) in one
            code word and n ≡ 2 (mod 4) in the other (Leghtas and colleagues,
            2013). Both are even. A lost photon moves them to n ≡ 3 and
            n ≡ 1, both odd. Measuring parity reveals the jump without saying
            which code word is stored, and the shift is tracked and undone.
          </p>
          <p>
            Mirrahimi and colleagues (2014) showed how to stabilise cat states
            with drives that exchange pairs of photons with the environment.
            Ofek and colleagues (2016) ran the four-component cat code with
            repeated parity measurements in a superconducting cavity and
            reached the <b>break-even point</b>: the corrected qubit lived about
            as long as the best uncorrected encoding in the same device (about
            10% longer, in their report).
          </p>
        </Prose>

        <Figure
          id="parity"
          label="An even cat before and after photon loss"
          caption="Dashed outlines are the stored even cat |C+⟩, with weight only on even n. Filled bars are the state after κt of loss; odd bars, in the warning hue, are the branch where one photon (or three) leaked. Parity is even weight minus odd weight. At |α|² = 4 and κt = 0.05 it falls from 1 to 0.677, so a parity check finds a flip with probability 0.161."
        >
          <BosonCatParity />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The photon numbers of an even cat"
          question="Take |C+⟩ with |α|² = 4. Find P(0), P(2), P(4) and the mean photon number."
          steps={[
            { do: <>Keep the even Poisson terms and renormalise: P(n) = 2e<sup>−4</sup> 4<sup>n</sup>/n! ÷ (1 + e<sup>−8</sup>).</>, why: <>Odd terms cancel, and the squared normaliser of |α⟩ + |−α⟩ is 1/(2(1 + e<sup>−2|α|²</sup>)).</> },
            { do: 'P(0) = 0.037, P(2) = 0.293, P(4) = 0.391.', why: 'Each is twice the coherent value, slightly reduced.' },
            { do: 'Mean = |α|² tanh(|α|²) = 4 tanh 4 = 4.00.', why: 'The odd cat has |α|² coth(|α|²), also 4.00 here.' },
          ]}
          answer={<p>Doubled even bars and no odd ones. After one lost photon the same bars move to odd n, so the parity changes sign while the size barely changes.</p>}
        />

        <Rail>
          <Trap
            claim="A cat state is a classical coin: the field is at +α or at −α, we just do not know which."
            truth="That would be a mixture, with a Wigner function of two blobs and nothing between them. The stripes and the negative value at the origin in Fig. 3 are interference, which a mixture does not have."
          />
          <Takeaway>
            |C±⟩ ∝ |α⟩ ± |−α⟩ have parity ±1. A lost photon maps |C+⟩ to
            |C−⟩, so loss flips parity, and a parity measurement detects it.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="In the four-component cat code, why does measuring parity not destroy the stored qubit?"
          answer="Both code words have even parity before a jump and odd parity after one. Parity therefore says whether a photon was lost, not which code word is stored, so the superposition of the two code words survives the measurement."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-bias') && (
      <Part
        id="part-bias"
        index={4}
        eyebrow="Biased noise"
        title="Bit flips need a jump across phase space; phase flips do not"
        lede="Take |α⟩ and |−α⟩ as the computational states. Then one kind of error becomes exponentially rare and the other grows with the cat's size."
      >
        <Split>
        <Prose>
          <p>
            A <b>cat qubit</b> uses the two coherent states as its
            computational basis: |0⟩ ≈ |α⟩ and |1⟩ ≈ |−α⟩. The cats are then
            the X basis: |+⟩ = |C+⟩ and |−⟩ = |C−⟩. Pairs of photons are pumped
            in and removed so that the state stays in the space spanned by
            |±α⟩; this is the stabilisation of part 03.
          </p>
          <p>
            A <b>bit flip</b> means going from |α⟩ to |−α⟩. The two blobs sit
            2√2|α| apart in x. Loss and small disturbances move a state only a
            little, so a bit flip needs the state to reach the far blob. How
            much the two states overlap sets the scale:
          </p>
          <MathText value="\langle \alpha | {-\alpha} \rangle = e^{-2\lvert\alpha\rvert^{2}}" display />
          <p>
            For a cat held in place by two-photon dissipation, theory predicts
            a bit-flip rate that falls as e<sup>−2|α|²</sup> times a prefactor
            set by the hardware. Experiments see the exponential fall, often
            with a smaller exponent, because other noise also pushes the state
            across. Fig. 5 therefore plots the overlap as a <b>bit-flip
            scale</b>, not as a device rate.
          </p>
          <p>
            A <b>phase flip</b> swaps |C+⟩ and |C−⟩. Part 03 showed a single
            lost photon does exactly that. Photons are lost at a total rate of
            about κ|α|², so for short times
          </p>
          <MathText value="P(\text{phase flip}) \approx |\alpha|^2 \kappa t" display />
          <p>
            Raising |α|² buys exponentially fewer bit flips for linearly more
            phase flips. Noise in which one error type dominates is called{' '}
            <b>biased noise</b>.
          </p>
        </Prose>

        <Figure
          id="bias"
          label="Bit-flip scale and phase-flip probability against |α|²"
          caption={<>Log scale. The accent line is the bit-flip scale e<sup>−2|α|²</sup>, a straight line falling one decade for every 1.15 photons. The warning line is the phase-flip probability after κt of loss, computed by the loss channel, which rises in proportion to |α|². Pick κt and drag |α|²: at κt = 0.01, going from |α|² = 2 to 4 cuts the bit-flip scale from 0.0183 to 3.35e−4 while the phase flips only double, from 0.0188 to 0.0382.</>}
        >
          <BosonBias />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Doubling the cat"
          question="At κt = 0.01 per cycle, compare |α|² = 2, 4 and 8."
          steps={[
            { do: <>Bit-flip scale e<sup>−2|α|²</sup>: 0.0183, 3.35e−4, 1.13e−7.</>, why: 'Each doubling squares the factor.' },
            { do: 'Phase flips from the loss channel: 0.0188, 0.0382, 0.0736.', why: 'Close to |α|²κt = 0.02, 0.04, 0.08.' },
            { do: 'Ratio phase to bit at |α|² = 8: about 650,000.', why: '0.0736 / 1.13e−7.' },
          ]}
          answer={<p>From |α|² = 2 to 8 the bit-flip scale drops by more than five orders of magnitude while phase flips grow about fourfold. The qubit now has one error type to fix instead of two.</p>}
        />

        <Rail>
          <Trap
            claim="A bigger cat is simply a better qubit."
            truth="Only against bit flips. Every extra photon is one more that can leak, so phase flips grow with |α|². A cat qubit still needs an outer code against phase flips, and the best |α|² balances the two (part 07)."
          />
          <Takeaway>
            In the |±α⟩ basis, bit flips scale as e<sup>−2|α|²</sup> and phase
            flips as |α|²κt. A cat qubit has strongly biased noise.
          </Takeaway>
        </Rail>
        </Split>

        <Split>
        <Prose>
          <p>
            Biased noise changes what the outer code must do. Guillaud and
            Mirrahimi (2019) proposed a <b>repetition code</b> of cat qubits:
            it corrects only phase flips, which is enough when bit flips are
            negligible, and it needs far fewer physical modes than a surface
            code. The catch is gates. A gate that turns a phase flip into a bit
            flip destroys the bias. Puri and colleagues (2020) showed that
            stabilised cats allow a CNOT that preserves the bias, which a
            two-level qubit cannot do.
          </p>
          <p>
            Lescanne and colleagues (2020) built a stabilised cat with
            two-photon dissipation in a superconducting circuit. As the two
            coherent states were pulled further apart, the bit-flip time grew
            exponentially while the phase-flip rate grew only linearly, as
            this part predicts. Grimm and colleagues (2020) held a cat in place
            a different way, with a Kerr nonlinearity and a two-photon drive
            (the <b>Kerr cat</b>). Its transverse relaxation time, which
            measures how long a superposition lasts, was more than ten times
            longer than a one-photon Fock encoding, and it could be read
            out and given gates while staying stabilised.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="Why bias matters for overhead">
            A surface code must protect against both error types at once.
            When one type is exponentially suppressed in hardware, a
            one-dimensional code against the other can be enough, and the
            number of physical elements per logical qubit falls.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Loss shrinks |α⟩ towards the vacuum. Why does that not cause bit flips directly?"
          answer="Loss takes |α⟩ to |α√η⟩, still on the same side of phase space. Shrinking alone never moves the blob to −α. Left uncorrected it would make the two blobs overlap, which is why the stabilisation pumps photon pairs back in to hold |α| fixed."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-gkp') && (
      <Part
        id="part-gkp"
        index={5}
        eyebrow="GKP codes"
        title="Code words that are combs in position and in momentum"
        lede="Gottesman, Kitaev and Preskill (2001) encoded a qubit in a grid of peaks. Small shifts in either quadrature then become correctable."
      >
        <Split>
        <Prose>
          <p>
            The <b>GKP code</b> (Gottesman, Kitaev and Preskill, 2001) uses
            states that are sharp in position. An ideal code word is a sum of
            position eigenstates |x⟩ on a comb:
          </p>
          <MathText value="|0_L\rangle = \sum_{s} |x = 2s\sqrt{\pi}\rangle" display />
          <MathText value="|1_L\rangle = \sum_{s} |x = (2s+1)\sqrt{\pi}\rangle" display />
          <p>
            Peaks of |0<sub>L</sub>⟩ are spaced 2√π = 3.545 apart. |1<sub>L</sub>⟩
            is the same comb shifted by √π = 1.772. So shifting x by √π is the
            logical X. In momentum the roles swap: |+<sub>L</sub>⟩ is a comb in
            p at even multiples of √π, and shifting p by √π is the logical Z.
          </p>
          <p>
            The <b>stabilisers</b> are shifts by 2√π in x and by 2√π in p.
            Both leave every code word unchanged. Two shifts in x and p
            generally do not commute: they pick up a phase e<sup>i·(shift in
            x)·(shift in p)</sup>. Here the product is 4π, the phase is 1, and
            the two stabilisers commute, which is what the spacing 2√π is
            chosen for.
          </p>
          <p>
            An ideal comb has infinitely narrow peaks and infinite extent, so
            infinite energy. A real state replaces each peak with a{' '}
            <b>squeezed</b> Gaussian of width Δ (a state narrower than the
            vacuum in x) and weights the peaks by a broad envelope of width
            1/Δ. Squeezing is quoted in decibels, S = −10 log₁₀ Δ². At 10 dB,
            Δ = 0.316, and each peak has a spread Δ/√2 = 0.224 against the
            vacuum&apos;s 0.707.
          </p>
        </Prose>

        <Figure
          id="gkp"
          label="An approximate GKP state in phase space"
          caption="The Wigner function of approximate GKP |0⟩ or |1⟩. Ticks under the x axis mark multiples of √π. Logical |0⟩ has positive peaks at even multiples, |1⟩ at odd ones, and both have a row of peaks in p as well; negative patches sit between. Lower the squeezing and the peaks smear into each other; raise it and the grid sharpens."
        >
          <BosonGkp />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How sharp is 10 dB?"
          question="A GKP state has 10 dB of squeezing. Find Δ, the spread of each peak, and compare it with the distance from a peak to the nearest peak of the other code word."
          steps={[
            { do: <>Δ² = 10<sup>−10/10</sup> = 0.1, so Δ = 0.316.</>, why: 'S = −10 log₁₀ Δ².' },
            { do: 'Peak spread Δ/√2 = 0.224.', why: 'Each peak has variance Δ²/2; the vacuum has Δ = 1.' },
            { do: 'The other code word is √π = 1.772 away, and the halfway mark is √π/2 = 0.886.', why: 'That is how far a shift may go before it is read the wrong way.' },
          ]}
          answer={<p>The halfway mark is about four spreads away, so a 10 dB state is already well resolved. At 6 dB the spread is 0.354 and the margin only 2.5 spreads.</p>}
        />

        <Rail>
          <Takeaway>
            GKP code words are combs of peaks at multiples of √π: even for
            |0⟩, odd for |1⟩. The stabilisers are shifts by 2√π in x and p.
            Finite squeezing gives each peak a width Δ/√2.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Why must the stabiliser shifts be 2√π rather than, say, 2 in each quadrature?"
          answer={<>A shift by a in x and a shift by b in p commute only when ab is a multiple of 2π. With a = b = 2√π the product is 4π, so they commute and can be measured together. With a = b = 2 the product is 4, the phase is e<sup>4i</sup> ≠ 1, and the two would not share eigenstates.</>}
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-gkp-errors') && (
      <Part
        id="part-gkp-errors"
        index={6}
        eyebrow="Correcting shifts"
        title="Measure x modulo √π, then shift back to the nearest peak"
        lede="Any small error moves the comb a little. The stabiliser measurement reads how far, without reading the logical state."
      >
        <Split>
        <Prose>
          <p>
            Model an error as a <b>shift</b>: x → x + u and p → p + v. Small
            random shifts describe many real errors. Photon loss followed by
            amplification, for example, is equivalent to random Gaussian
            shifts, so this model covers loss too.
          </p>
          <p>
            Measuring the stabilisers reveals x modulo √π: both code words
            have peaks only at multiples of √π, so the remainder is the shift
            u, folded into the range −√π/2 to √π/2. The same holds for p. The
            measurement does not say which multiple, so it does not reveal the
            logical state.
          </p>
          <p>
            Correction shifts the state back by the measured remainder. That
            restores the comb exactly when |u| &lt; √π/2 = 0.886. If u is
            between √π/2 and 3√π/2, the nearest multiple of √π is the wrong
            one: the correction completes a shift by √π, which is a logical X.
            A logical error happens whenever u rounds to an odd multiple of
            √π. In p the same rule gives a logical Z.
          </p>
          <p>
            For Gaussian shifts of standard deviation σ the logical error per
            quadrature is the probability that u lands in an odd band. Finite
            squeezing adds its own spread Δ/√2, so to first approximation the
            effective width is σ<sub>eff</sub> = √(σ² + Δ²/2).
          </p>
        </Prose>

        <Figure
          id="shift"
          label="Decoding a shift, and the logical error against shift width"
          caption="Top: the x axis in multiples of √π. Shaded bands are shifts that round to an even multiple and are corrected; the dot turns to the warning hue when the shift rounds to an odd multiple, a logical flip. Bottom: the probability of a logical error in either quadrature against the noise width σ, on a log scale. At σ = 0.3 on an ideal grid it is 0.0063; add 10 dB or 6 dB of finite squeezing and the curve moves up."
        >
          <BosonGkpShift />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How fast errors fall with shift width"
          question="Gaussian shifts of width σ hit both quadratures. Find the logical error probability for σ = 0.3 and σ = 0.4."
          steps={[
            { do: 'σ = 0.3: the threshold 0.886 is 2.95σ away. Two tails give 0.00314 per quadrature.', why: 'Rounding to ±√π flips the qubit; larger odd bands add almost nothing.' },
            { do: 'Either quadrature: 1 − (1 − 0.00314)² = 0.00626.', why: 'X and Z errors are independent here.' },
            { do: 'σ = 0.4: 0.0267 per quadrature, 0.0527 in total.', why: 'The threshold is now only 2.2σ away.' },
          ]}
          answer={<p>A third more shift raises the error eightfold. The same steep fall works the other way: a 10 dB grid with no extra noise has σ<sub>eff</sub> = 0.224 and a logical error of 1.48e−4.</p>}
        />

        <Rail>
          <Trap
            claim="Measuring x would collapse the GKP qubit, so its errors cannot be measured."
            truth="The correction measures x modulo √π, not x. Both code words agree on that remainder, so it carries information about the error only."
          />
          <Takeaway>
            A GKP qubit corrects any shift smaller than √π/2 in each
            quadrature. With Gaussian shifts of width σ the logical error falls
            steeply as σ shrinks.
          </Takeaway>
        </Rail>
        </Split>

        <Split>
        <Prose>
          <p>
            GKP states have been made and corrected in experiments. Flühmann
            and colleagues (2019) prepared them in the motion of a trapped
            ion. Campagne-Ibarcq and colleagues (2020) stabilised a GKP qubit
            in a superconducting cavity with repeated measurements of both
            quadratures, and corrected it without discarding runs. Sivak and
            colleagues (2023) ran real-time GKP error correction past
            break-even: the corrected qubit kept its state about 2.3 times
            longer than the best uncorrected encoding available in the same
            device.
          </p>
        </Prose>
        <Rail>
          <RealWorld title="Where the residual helps">
            The decoder learns more than a bit. A remainder near 0 means the
            correction is almost certainly right; one near ±√π/2 means a coin
            toss. An outer code can use that confidence when it decodes.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A shift u = 0.9 hits a GKP |0⟩. What does the correction do, and what is the result?"
          answer="0.9 is just past √π/2 = 0.886, so the nearest multiple of √π is 1·√π. The correction shifts by √π − 0.9 = 0.87 more, completing a shift by √π: the state becomes |1⟩, a logical X error."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-outlook') && (
      <Part
        id="part-outlook"
        index={7}
        eyebrow="Outlook"
        title="A bosonic code is an inner code; an outer code finishes the job"
        lede="No single oscillator reaches the error rates a large computation needs. The bosonic qubit is the physical qubit of a larger code."
      >
        <Split>
        <Prose>
          <p>
            A bosonic code lowers or reshapes the error of one qubit, but it
            does not make it arbitrarily small. The plan in every proposal is{' '}
            <b>concatenation</b>: treat each bosonic qubit as a physical qubit
            of an outer qubit code such as those of{' '}
            <LessonLink id="surface_code" /> and{' '}
            <LessonLink id="fault_tolerant_quantum_computing" />.
          </p>
          <p>
            For cat qubits the outer code can be a repetition code against
            phase flips. Fig. 8 shows a toy version: d cats, κt = 0.01 of loss
            per cycle, majority vote on phase flips, and bit flips modelled as
            e<sup>−2|α|²</sup> per cat per cycle with nothing to correct them.
            In this code a bit flip on any one cat is a logical error, so the
            bit flips add d times.
            The bit-flip model is an assumption with prefactor 1, chosen to
            show the trade-off, not a device figure. Small |α|² loses to bit
            flips, large |α|² to phase flips, and in between there is a best
            cat size.
          </p>
          <p>
            In 2025 Amazon Web Services described a chip, Ocelot, that runs
            this idea (Putterman and colleagues, 2025): stabilised cat qubits
            in a repetition code of distance up to 5, with transmon ancillas
            measuring the phase-flip syndromes. Going from distance 3 to
            distance 5 lowered the logical phase-flip error, the sign that the
            outer code works, and the total logical error was about 1.7% per
            cycle at both distances. For GKP qubits the
            outer code is usually a surface code, whose decoder can use the
            measured remainders of part 06 as confidence weights. Optical GKP
            states are also pursued for <LessonLink id="photonic_computing" />,
            where they would make photonic qubits correctable.
          </p>
          <p>
            Hardware needs are demanding. The cavity must have a long photon
            lifetime. A nonlinear element, usually a transmon or a related
            junction circuit, is needed to measure parity or to pump photon
            pairs, and its own errors can spread into the cavity. GKP states
            need strong effective squeezing, and preparing them reliably and
            fast is still hard. Other bosonic codes exist too, such as the
            binomial codes of Michael and colleagues (2016), which protect
            against a fixed number of lost photons with fewer of them.
          </p>
        </Prose>

        <Figure
          id="repetition"
          label="A toy repetition code of cat qubits"
          caption={<>Logical error per cycle of d cat qubits against |α|², log scale, at κt = 0.01. Phase flips are majority-voted by the repetition code; bit flips are modelled as e<sup>−2|α|²</sup> per cat and add d times. Pick d: the curve dips to a best |α|² and rises on both sides. Longer codes push the best point to larger cats, from |α|² = 2.5 at d = 1 to 5.5 at d = 7: they push phase flips so low that the uncorrected bit flips set the floor, and only a larger cat lowers it.</>}
        >
          <BosonRepetition />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Five cats against one"
          question="At κt = 0.01 and |α|² = 6, compare one cat with a repetition code of d = 5. Then try |α|² = 2 with d = 5."
          steps={[
            { do: 'One cat: phase flips 0.0563 per cycle.', why: <>Bit flips, e<sup>−12</sup> = 6.1e−6, are negligible.</> },
            { do: 'd = 5: majority vote fails with 0.00164; bit flips add 5 · 6.1e−6. Total 0.00167.', why: 'Three or more of five cats must flip.' },
            { do: <>d = 5 at |α|² = 2: bit flips 5 · e<sup>−4</sup> = 0.0916 swamp everything.</>, why: 'The repetition code cannot touch them.' },
          ]}
          answer={<p>At |α|² = 6 five cats beat one by a factor of about 34. At |α|² = 2 they are worse than one cat. The outer code only helps when the inner code has made the noise biased enough.</p>}
        />

        <Rail>
          <Takeaway>
            Bosonic qubits become the physical qubits of an outer code:
            repetition codes for biased cats, surface codes for GKP. The inner
            code sets how much the outer code has to do.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Why can a repetition code be enough for cat qubits but not for ordinary transmon qubits?"
          answer="A repetition code corrects one error type only. Cat qubits suppress bit flips exponentially in |α|², so phase flips are the only type that needs correcting. A transmon suffers both types at comparable rates, so it needs a code like the surface code that handles both."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={8}
        eyebrow="The chapter on one page"
        title="What the chapter showed, and what each claim rests on"
        lede="Seven claims, each next to the part and the reason that supports it."
      >
        <Split>
        <ProtocolRecap
          caption="The claims of this chapter, in part order."
          rows={RECAP}
        />

        <Rail>
          <Takeaway>
            One oscillator can hold a qubit. Cat codes trade photon number for
            biased noise; GKP codes turn small shifts into correctable ones;
            both feed an outer qubit code.
          </Takeaway>
          <SelfCheck
            question="In one sentence: what does each code do with photon loss?"
            answer="A cat code turns loss into phase flips that a parity check or an outer repetition code handles, while bit flips stay exponentially rare; a GKP code treats loss as small shifts and undoes any shift smaller than √π/2."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The Quantum Optics elective ends here. The lab below runs a cat qubit under loss, a GKP qubit under random shifts, and the Wigner functions of all three states. A related project, the <Link to="/projects/cluster-state-mbqc" className="lesson-link">cluster state project</Link>, returns to the photonic route of the previous lesson: computing by measurement.</>}
        settled={[
          'Describe Fock and coherent states and compute their fidelity under photon loss.',
          'Explain why a cat state has definite parity and why a lost photon flips it.',
          <>State the bias of a cat qubit: bit flips as e<sup>−2|α|²</sup>, phase flips as |α|²κt.</>,
          'Describe GKP code words and correct a shift modulo √π.',
          'Explain why bosonic codes are concatenated with an outer code.',
        ]}
        deferred={[
          {
            k: 'Stabilisation dynamics',
            v: <>How two-photon pumping and dissipation hold a cat in place was described, not solved. It needs the master equation of <LessonLink id="master_equation" /> with a two-photon jump operator and a nonlinear drive.</>,
          },
          {
            k: 'GKP state preparation',
            v: 'Preparing a GKP state needs a sequence of conditional displacements or a measurement-based protocol, and its error budget is a field of its own.',
          },
          {
            k: 'Fault-tolerant gates',
            v: 'Bias-preserving gates for cats and Gaussian gates for GKP were named only. Their error propagation decides the threshold of the outer code.',
          },
          {
            k: 'Further reading',
            v: 'Gerry and Knight, Introductory Quantum Optics, on coherent states, cat states and the Wigner function. Gottesman, Kitaev and Preskill, Encoding a qubit in an oscillator, Phys. Rev. A 64, 012310 (2001). Mirrahimi et al., Dynamically protected cat-qubits, New J. Phys. 16, 045014 (2014). Grimsmo and Puri, Quantum error correction with the Gottesman-Kitaev-Preskill code, PRX Quantum 2, 020101 (2021), a review.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
