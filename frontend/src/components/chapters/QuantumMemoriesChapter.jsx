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
import QmWait from './figures/QmWait.jsx'
import QmDecay from './figures/QmDecay.jsx'
import QmLambda from './figures/QmLambda.jsx'
import QmEit from './figures/QmEit.jsx'
import QmStore from './figures/QmStore.jsx'
import QmAfc from './figures/QmAfc.jsx'
import QmDlcz from './figures/QmDlcz.jsx'
import './chapters.css'

/**
 * Quantum Memories, a lesson of QTM 11 Introduction to Quantum
 * Communication (AICTE: "No-cloning theorem; quantum memories; quantum
 * repeaters").
 *
 * Follows Lvovsky, Sanders and Tittel, Nature Photonics 3, 706 (2009) for
 * the figures of merit and the protocols; Fleischhauer, Imamoglu and
 * Marangos, Rev. Mod. Phys. 77, 633 (2005) for EIT; Afzelius et al.,
 * Phys. Rev. A 79, 052329 (2009) for the atomic frequency comb; Duan,
 * Lukin, Cirac and Zoller, Nature 414, 413 (2001); and Sangouard et al.,
 * Rev. Mod. Phys. 83, 33 (2011) for what repeaters need.
 *
 *  - 01 why a repeater has to wait, and so needs a memory.
 *  - 02 figures of merit: efficiency, storage time and its two decay laws,
 *       bandwidth, modes, fidelity, on-demand recall.
 *  - 03 EIT: the Λ system and the transparency window.
 *  - 04 slow light and the dark-state polariton; stopping light.
 *  - 05 inhomogeneous broadening and the photon echo.
 *  - 06 the atomic frequency comb.
 *  - 07 DLCZ: a memory that makes its own photon.
 *  - 08 what a repeater asks of a memory.
 *  - 09 the lesson on one page.
 *
 * Every number comes from lib/qcomm/memories.js; the chapter test pins
 * them.
 */

const FIGURES = ['wait', 'decay', 'lambda', 'eit', 'store', 'afc', 'dlcz']

const RECORD = [
  { k: 'Assumes', v: <>Rabi oscillations and the rotating wave approximation from <LessonLink id="light_matter_interaction" />, decay and dephasing from <LessonLink id="master_equation" />, and fibre loss and key rates from <LessonLink id="qkd_in_practice" />.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A repeater must hold one link\'s entanglement while its neighbour keeps trying, so it needs a memory.', rests: '100 km links: one round 0.5 ms, p = 0.05, both links in 14.9 ms on average (Fig. 1).' },
  { claim: 'A memory is judged by efficiency, storage time, bandwidth, number of modes, fidelity and whether recall is on demand.', rests: 'After the 14.9 ms wait, τ = 100 ms keeps 86 % and τ = 10 ms keeps 23 %.' },
  { claim: 'An inhomogeneous ensemble dephases as a Gaussian in time, not an exponential.', rests: 'σ = 2π × 1 MHz: 0.67 against 0.53 at 100 ns, 0.21 against 0.28 at 200 ns (Fig. 2).' },
  { claim: 'In a Λ system a control field opens a transparency window where the probe is not absorbed.', rests: 'd = 20: transmission e⁻²⁰ without control, 1 with it, on resonance (Figs. 3 and 4).' },
  { claim: 'The window slows light, and the delay times the width is fixed by the optical depth.', rests: '0.772 µs and 0.767 MHz at Ωc = 2π × 5 MHz; the product 0.593 at every control (Fig. 4).' },
  { claim: 'Switching the control off maps the pulse onto a spin wave; switching it on reads it out.', rests: '12.9 km/s in a 1 cm cloud; photonic share 4.3 × 10⁻⁵ (Fig. 5).' },
  { claim: 'An atomic frequency comb rephases by itself after 1/Δ and stores many modes at once.', rests: 'Forward recall peaks at d/F = 2 below 54 %; backward reaches 64 % at F = 4, d = 20 (Fig. 6).' },
  { claim: 'DLCZ heralds a stored excitation with its own photon, trading rate for purity.', rests: 'p = 0.01: cross-correlation 101, 5,000 heralds a second (Fig. 7).' },
  { claim: 'Many modes, not only long storage, are what make a repeater fast.', rests: '100 modes cut the 100 km pair wait from 14.9 ms to 0.506 ms.' },
]

export default function QuantumMemoriesChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('quantum_memories', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="quantum_memories"
        title="Quantum Memories"
        lede="A photon cannot be copied and cannot be amplified, and it moves at the speed of light. To use it later we have to stop it: transfer its quantum state into matter, hold it, and turn it back into a photon when it is needed. This lesson explains why long distance quantum communication needs this, how to measure a memory, and three ways to build one."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Compute how long a repeater node waits for its neighbour, and why that needs a memory.</li>
            <li>Name a memory&apos;s figures of merit and tell exponential decay from Gaussian dephasing.</li>
            <li>Explain electromagnetically induced transparency in a Λ system and read the transparency window.</li>
            <li>Compute the group delay and speed of slow light, and explain how switching off the control stores a pulse.</li>
            <li>Explain why a plain photon echo fails for single photons and how an atomic frequency comb fixes it.</li>
            <li>Compute atomic frequency comb efficiencies forward and backward.</li>
            <li>Describe the DLCZ write and read steps and the rate against purity trade-off.</li>
            <li>Say what a repeater needs from a memory, and why multimode capacity matters.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-why') && (
      <Part
        id="part-why"
        index={1}
        eyebrow="Why store a photon"
        title="A repeater has to wait for its neighbour"
        lede="A long link is built from short links that each succeed at a random time. What holds the early successes while the rest catch up?"
      >
        <Split>
        <Prose>
          <p>
            Fibre loses light exponentially: 0.2 dB per kilometre at
            1550 nm, so 50 km pass one photon in ten. A quantum state cannot
            be amplified, because an amplifier would copy it and the
            no-cloning theorem forbids that. A <b>quantum repeater</b>{' '}
            instead cuts the distance into elementary links of length
            L<sub>0</sub>, entangles each link separately, and joins the
            links by entanglement swapping.
          </p>
          <p>
            Take one elementary link with a <b>heralding station</b> in the
            middle. Each end sends a photon towards the station; a click
            there announces, or <b>heralds</b>, that the two ends are now
            entangled. One attempt takes L<sub>0</sub>/c: the photon travels
            L<sub>0</sub>/2 to the station and the classical herald travels
            L<sub>0</sub>/2 back. In fibre c is about 2 × 10⁸ m/s, so a
            100 km link allows one attempt every 0.5 ms.
          </p>
          <p>
            An attempt succeeds with probability p. With one photon crossing
            half the link and η<sub>0</sub> = 0.5 for the source and
            detector together, p = 0.5 × 10<sup>−1</sup> = 0.05 at 100 km.
            So one link needs 1/p = 20 rounds, 10 ms, on average. The link
            next to it succeeds at a different random time. The node between
            them must keep its half of the first link until the second one
            arrives. That keeping is the job of a <b>quantum memory</b>.
          </p>
          <p>
            Set the link length in Fig. 1 to 100 km: the pair of links needs
            14.9 ms to both herald with one mode a round, and 0.506 ms once
            100 modes are tried each round. Push it to 200 km and watch the
            wait climb past a tenth of a second, because p falls
            exponentially with length.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="wait"
            label="How long a repeater memory must wait"
            caption="Expected time until two neighbouring links have both heralded, against link length, on a log axis. η0 = 0.5 and 0.2 dB/km. Solid: one mode at a time. Dashed: 100 modes tried in each round. At 100 km the pair needs 14.9 ms with one mode and 0.506 ms with 100. The wait grows quickly with length because p falls exponentially."
          >
            <QmWait />
          </Figure>

          <Takeaway>
            Links in a repeater succeed at random times. A node must store
            the first success until its neighbour succeeds, for many
            milliseconds at 100 km.
          </Takeaway>

          <Trap
            claim="A faster source would remove the need to wait."
            truth="The round time L0/c is set by the speed of light in fibre: the node cannot learn whether an attempt worked before the herald arrives. A faster source helps only if many attempts are kept in flight at once, which needs a memory with many modes."
          />
        </Rail>
        </Split>

        <Worked
          title="The wait for two links"
          question="Two neighbouring 100 km links each succeed with p = 0.05 per 0.5 ms round. How long until both have succeeded?"
          steps={[
            { do: 'One link alone needs 1/p = 20 rounds on average.', why: 'Each round is an independent try with success probability p.' },
            { do: 'Both links need the larger of two such waits: (3 − 2p)/(p(2 − p)) = 29.7 rounds.', why: 'For small p this is close to 3/(2p) = 30: the second link takes half as long again as the first.' },
            { do: 'Multiply by the round time: 29.7 × 0.5 ms = 14.9 ms.', why: 'Each round costs one L0/c.' },
          ]}
          answer={<p>About 14.9 ms. The memory at the shared node must keep its state for at least that long, and much longer once links are nested into longer ones.</p>}
        />

        <SelfCheck
          question="At 1,000 km, how long does a single herald take to cross the whole distance in fibre?"
          answer="1,000 km at 2 × 10⁸ m/s is 5 ms. Any memory at the ends of a 1,000 km repeater has to hold its state at least that long, before any waiting for failed attempts."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-merit') && (
      <Part
        id="part-merit"
        index={2}
        eyebrow="Figures of merit"
        title="How to judge a memory"
        lede="What makes one quantum memory better than another? Six numbers, and no device yet leads on all of them."
      >
        <Split>
        <Prose>
          <p>
            <b>Efficiency</b> η is the probability that a photon sent in
            comes back out. <b>Storage time</b> is how long the state can be
            held. The efficiency falls with storage time t, and how it falls
            depends on the cause.
          </p>
          <p>
            If each atom loses its coherence at random, independently, the
            decay is <b>exponential</b> with a lifetime τ:
          </p>
          <MathText value="\eta(t) = \eta_0\, e^{-t/\tau}." display />
          <p>
            In an ensemble the atoms also have slightly different
            frequencies, spread with standard deviation σ (in rad/s). Each
            atom&apos;s phase runs at its own rate, so the stored wave
            <b> dephases</b>. For a Gaussian spread the coherence falls as
            e<sup>−σ²t²/2</sup>, and the efficiency, its square, as
          </p>
          <MathText value="\eta(t) = \eta_0\, e^{-\sigma^2 t^2}." display />
          <p>
            The other figures: <b>bandwidth</b>, the range of frequencies the
            memory accepts, which sets how short a photon it can take;
            <b> multimode capacity</b>, how many photons in different time
            slots or frequencies it can hold at once; <b>fidelity</b>, the
            overlap of the recalled state with the stored one; and whether
            recall is <b>on demand</b> (any time we choose) or fixed in
            advance.
          </p>
          <p>
            Step the storage time in Fig. 2 and watch the two laws cross. The
            Gaussian memory leads at first, 0.67 against 0.53 at 100 ns, then
            falls behind, 0.21 against 0.28 at 200 ns. Both pass through 0.37
            at 159 ns, where they are set to meet.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="decay"
            label="Two ways a stored excitation fades"
            caption="Efficiency against storage time for two memories that both fall to 1/e at 159 ns. Solid: Gaussian dephasing with σ = 2π × 1 MHz. Dashed: exponential decay with τ = 1/σ. The Gaussian is higher at first, 0.67 against 0.53 at 100 ns, and then lower, 0.21 against 0.28 at 200 ns. Dephasing is reversible; exponential loss is not."
          >
            <QmDecay />
          </Figure>

          <Takeaway>
            Efficiency, storage time, bandwidth, modes, fidelity and
            on-demand recall. Ensembles dephase as a Gaussian, which a
            rephasing step can undo.
          </Takeaway>

          <RealWorld title="Fidelity with noise">
            If a memory adds unpolarised noise counts n to signal s, half the
            noise lands in the wrong output and F = 1 − n/(2(s + n)). With
            s = 0.5 and n = 0.01, F = 0.990; at s = 0.1 it drops to 0.955.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Is the memory good enough?"
          question="The 100 km pair wait is 14.9 ms. What fraction of a stored photon survives in a memory with τ = 100 ms? With τ = 10 ms?"
          steps={[
            { do: 'τ = 100 ms: exp(−14.9/100) = 0.86.', why: 'Exponential decay over 14.9 ms.' },
            { do: 'τ = 10 ms: exp(−14.9/10) = 0.23.', why: 'The wait is longer than the lifetime.' },
          ]}
          answer={<p>86 % against 23 %. A rule of thumb follows: the storage time should be many times the expected wait, or the memory throws away most of what the links produced.</p>}
        />

        <SelfCheck
          question="Why can a dephasing loss be undone and an exponential loss not?"
          answer="In dephasing every atom keeps its coherence; the atoms only drift out of step because they run at different, fixed frequencies. Reversing the drift brings them back in step. In exponential decay coherence is lost to the environment, and nothing inside the memory remembers it."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-eit') && (
      <Part
        id="part-eit"
        index={3}
        eyebrow="EIT"
        title="A control laser makes a cloud transparent"
        lede="How can a second laser make an opaque cloud let a probe straight through? Two paths to the same excited state interfere and cancel the absorption."
      >
        <Split>
        <Prose>
          <p>
            A <b>Λ system</b> has two long-lived ground states |1⟩ and |2⟩
            and one excited state |3⟩ (Fig. 3). The probe, the light we want
            to store, drives |1⟩ to |3⟩. A strong <b>control</b> field with
            Rabi frequency Ω<sub>c</sub> drives |2⟩ to |3⟩. The excited
            state decays, and γ, half its decay rate, is the rate at which
            the optical coherence is lost. In Fig. 3, follow the two arrows
            into |3⟩: the interference between them is the whole mechanism.
          </p>
          <p>
            Without the control, a cloud of optical depth d transmits
            e<sup>−d</sup> of the probe on resonance: for d = 20 that is
            2 × 10<sup>−9</sup>. With the control on, the atoms are driven
            into the <b>dark state</b>, a superposition of |1⟩ and |2⟩ in
            which the two routes to |3⟩ have opposite amplitudes and cancel.
            Nothing reaches |3⟩, so nothing is absorbed. This is
            <b> electromagnetically induced transparency</b>, EIT.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="lambda"
            label="The Λ system"
            caption="Two ground states and one excited state. The weak probe drives |1⟩ to |3⟩, the strong control drives |2⟩ to |3⟩, and |3⟩ decays at Γ = 2γ. The two paths into |3⟩ interfere."
          >
            <QmLambda />
          </Figure>

          <Takeaway>
            In a Λ system a strong control field makes the probe&apos;s
            absorption cancel on two-photon resonance.
          </Takeaway>
        </Rail>
        </Split>

        <Split>
        <Prose>
          <p>
            The probe transmission is e<sup>−d Re χ̃</sup>, with the
            normalised susceptibility
          </p>
          <MathText value="\tilde\chi(\delta) = \frac{\gamma(\gamma_{21} - i\delta)}{(\gamma - i\delta)(\gamma_{21} - i\delta) + \Omega_c^2/4}," display />
          <p>
            where δ is the probe detuning and γ<sub>21</sub> the decay rate
            of the coherence between |1⟩ and |2⟩. With Ω<sub>c</sub> = 0
            this is the ordinary absorption line. With the control on and
            γ<sub>21</sub> = 0, χ̃(0) = 0 exactly: full transparency on
            resonance (Fig. 4).
          </p>
          <p>
            The window has a width that grows as Ω<sub>c</sub>². For
            rubidium, γ = 2π × 3.03 MHz, and at d = 20 the window is
            0.123 MHz wide at Ω<sub>c</sub> = 2π × 2 MHz, 0.767 MHz at
            2π × 5 MHz and 3.07 MHz at 2π × 10 MHz. A finite γ<sub>21</sub>{' '}
            fills the window in: with γ<sub>21</sub> = 2π × 10 kHz the
            peak transmission is 0.56, 0.91 and 0.98 at the same three
            controls.
          </p>
          <p>
            Switch the control off in Fig. 4 and the cloud is an absorption
            line, passing e⁻²⁰ on resonance. Turn it to 2π × 5 MHz and a
            transparency window opens at δ = 0, 0.767 MHz wide.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="eit"
            label="The transparency window"
            caption="Probe transmission through rubidium with d = 20 against probe detuning. Dashed: control off, an absorption line that passes e⁻²⁰ on resonance. Solid: control on, with a window at δ = 0. A stronger control widens the window and shortens the delay: 0.767 MHz and 0.772 µs at Ωc = 2π × 5 MHz."
          >
            <QmEit />
          </Figure>

          <Trap
            claim="EIT works because the control laser saturates the transition."
            truth="Saturation would need the probe transition itself to be driven hard. EIT is interference between two pathways into |3⟩; it works even when the probe is a single photon and the control is far below saturation of the probe line."
          />
        </Rail>
        </Split>

        <Worked
          title="Transparency on resonance"
          question="Show that χ̃(0) = 0 when γ21 = 0 and the control is on, and that χ̃(0) = 1 when the control is off."
          steps={[
            { do: 'Control on, γ21 = 0, δ = 0: the numerator γ(0 − 0) is 0, the denominator Ωc²/4 is not.', why: 'So χ̃ = 0 and the transmission is e⁰ = 1.' },
            { do: 'Control off: χ̃ reduces to γ/(γ − iδ), which is 1 at δ = 0.', why: 'So the transmission is e⁻ᵈ, the plain absorption.' },
          ]}
          answer={<p>On resonance the control switches the cloud from transmitting 2 × 10⁻⁹ to transmitting everything, for d = 20.</p>}
        />

        <SelfCheck
          question="The control is halved from 2π × 10 MHz to 2π × 5 MHz. By what factor does the window narrow?"
          answer="By 4, since the width grows as Ωc²: from 3.07 MHz to 0.767 MHz."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-slow') && (
      <Part
        id="part-slow"
        index={4}
        eyebrow="Slow and stopped light"
        title="Slow light, and how to stop it"
        lede="The window lets the probe through. Can the same window also bring the pulse to a halt and hold it?"
      >
        <Split>
        <Prose>
          <p>
            Across the window the phase of the probe changes steeply with
            frequency. A steep phase slope is a large <b>group delay</b>: the
            pulse envelope comes out late. With γ<sub>21</sub> = 0 the
            delay is
          </p>
          <MathText value="\tau_g = \frac{2 d \gamma}{\Omega_c^2}." display />
          <p>
            At d = 20 and Ω<sub>c</sub> = 2π × 5 MHz, τ<sub>g</sub> =
            0.772 µs. A 1 cm cloud then has a group velocity
            v<sub>g</sub> = 1 cm / 0.772 µs = 12.9 km/s, about 23,000 times
            slower than light in vacuum. A 1 µs pulse, 300 m long in vacuum,
            is compressed to 1.29 cm, so it fits inside the cloud.
          </p>
          <p>
            Inside the medium the pulse is a <b>dark-state polariton</b>: part
            light, part spin wave (a coherence between |1⟩ and |2⟩ spread
            over the atoms). The light share is v<sub>g</sub>/c, here
            4.3 × 10<sup>−5</sup>. Now turn the control down slowly. The
            group velocity falls to zero and the light share with it: the
            whole pulse becomes a spin wave, held in the ground states.
            Turning the control back on reverses the mapping and the pulse
            leaves (Fig. 5). The recall time is chosen by us, so EIT
            memories are <b>on demand</b>.
          </p>
          <p>
            In Fig. 5 the control ramps off and the pulse waits as a spin
            wave. Set the storage time to 5 µs and the output pulse leaves
            that much later; the quiet gap in the middle is the stored
            interval.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="store"
            label="Stopping light by switching off the control"
            caption="The timeline of an EIT memory. The probe enters (dashed) while the control is on and slows inside the cloud. The control ramps to zero and the pulse is held as a spin wave for the chosen time, then the control returns and the pulse leaves (solid). At Ωc = 2π × 5 MHz light moves at 12.9 km/s and a 1 µs pulse is 1.29 cm long inside."
          >
            <QmStore />
          </Figure>

          <Takeaway>
            EIT delays a pulse by 2dγ/Ωc². Turning the control off maps the
            light onto a spin wave; turning it on maps it back, on demand.
          </Takeaway>

          <RealWorld title="Light at bicycle speed">
            In 1999 Hau and colleagues slowed light to 17 m/s in a cold
            sodium gas, and in 2001 groups at Harvard stopped and released
            it. Cold atom EIT memories have since reached efficiencies near
            90 %.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Delay against bandwidth"
          question="A weaker control gives a longer delay. Why not make the control weak and the delay long?"
          steps={[
            { do: 'At 2π × 2 MHz: delay 4.83 µs, window 0.123 MHz.', why: 'Delay grows as 1/Ωc², width as Ωc².' },
            { do: 'At 2π × 10 MHz: delay 0.193 µs, window 3.07 MHz.', why: 'The same two scalings in reverse.' },
            { do: 'Delay times width is 0.593 in both cases: √(d ln 2)/2π at d = 20.', why: 'The control cancels out of the product.' },
          ]}
          answer={<p>A longer delay comes with a narrower window, which only fits a longer pulse. To delay a pulse by many of its own lengths, raise the optical depth: quadrupling d to 80 doubles the product.</p>}
        />

        <SelfCheck
          question="Does stopping the light store the photon's energy in the atoms?"
          answer="No. The energy goes into the control field during the ramp down (by stimulated emission into it) and is taken back at readout. What is stored is the probe's quantum state, as a coherence between the two ground states."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-echo') && (
      <Part
        id="part-echo"
        index={5}
        eyebrow="Rephasing"
        title="Photon echoes: drift apart, then rephase"
        lede="A doped crystal holds each ion's coherence for a long time but smears their frequencies. How do you store a photon in a line that dephases in a nanosecond?"
      >
        <Split>
        <Prose>
          <p>
            In a crystal doped with rare-earth ions such as europium,
            praseodymium or erbium, each ion sits in a slightly different
            local field. The ensemble line is <b>inhomogeneously
            broadened</b>, often to gigahertz, while each ion&apos;s own line
            is far narrower. A photon absorbed by such an ensemble creates a
            collective excitation, and within a nanosecond it has dephased
            (Fig. 2): the ions&apos; phases run at different rates.
          </p>
          <p>
            In a <b>two-pulse photon echo</b> a strong π pulse at time
            t<sub>1</sub> flips every ion&apos;s phase. The fast ions are now
            behind and the slow ones ahead, and at 2t<sub>1</sub> they all
            meet: the ensemble rephases and emits an echo of the input.
          </p>
          <p>
            For single photons this fails. The π pulse inverts the medium,
            putting most ions in the excited state, and an inverted medium
            amplifies: spontaneous emission adds noise photons at the echo
            time, far more than the one signal photon. The repair is to
            rephase without inverting the medium, which the next part
            does.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Inhomogeneous broadening dephases an ensemble quickly but
            reversibly. A π pulse rephases it, but the inversion it causes
            drowns a single photon in noise.
          </Takeaway>

          <Trap
            claim="A wide inhomogeneous line is a defect a memory must avoid."
            truth="It sets the bandwidth. A gigahertz line can absorb a nanosecond photon, which a narrow line cannot. The task is to rephase it, not to remove it."
          />
        </Rail>
        </Split>

        <Worked
          title="Dephasing time of a broadened line"
          question="An ensemble's detunings have σ = 2π × 1 MHz. When has its efficiency fallen to 1/e?"
          steps={[
            { do: 'Set σ²t² = 1, so t = 1/σ.', why: 'The efficiency is exp(−σ²t²).' },
            { do: 't = 1/(2π × 10⁶ s⁻¹) = 159 ns.', why: 'σ is in rad/s.' },
          ]}
          answer={<p>159 ns. A gigahertz-wide line dephases in about a thousand times less, a fraction of a nanosecond, which is why rare-earth memories must rephase.</p>}
        />

        <SelfCheck
          question="An echo appears at 2t1. If the π pulse is sent at 400 ns, when does the echo appear?"
          answer="At 800 ns: the ions take as long to come back into step as they took to drift apart."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-afc') && (
      <Part
        id="part-afc"
        index={6}
        eyebrow="Atomic frequency comb"
        title="A comb of lines rephases by itself"
        lede="How do you rephase an ensemble without the inverting pulse that drowns a single photon in noise? Shape its absorption into evenly spaced teeth."
      >
        <Split>
        <Prose>
          <p>
            In an <b>atomic frequency comb</b> (AFC) the broad line is first
            prepared by optical pumping into narrow teeth spaced Δ apart in
            frequency. A photon whose bandwidth covers many teeth is
            absorbed by all of them at once. Every tooth&apos;s phase runs
            at a multiple of Δ, so after a time
          </p>
          <MathText value="t = \frac{1}{\Delta} \quad (\Delta \text{ in Hz})" display />
          <p>
            all teeth are in phase again and the ensemble re-emits the
            photon. For Δ = 1 MHz the echo comes after 1 µs. No inverting
            pulse is used, so no noise is added.
          </p>
          <p>
            Two numbers set the efficiency: the <b>finesse</b> F, the tooth
            spacing over the tooth width, and the peak optical depth d. The
            comb absorbs as if its depth were d/F. Afzelius and colleagues
            showed that forward recall gives
          </p>
          <MathText value="\eta_f = \left(\tfrac{d}{F}\right)^2 e^{-d/F}\, e^{-7/F^2}," display />
          <p>
            which peaks at d/F = 2 and can never exceed 4e<sup>−2</sup>,
            54 %: a dense comb re-absorbs its own echo. Sending the echo
            backwards, by a phase-matching trick, gives
            η<sub>b</sub> = (1 − e<sup>−d/F</sup>)² e<sup>−7/F²</sup>, which
            approaches the tooth factor e<sup>−7/F²</sup> as d grows.
          </p>
          <p>
            At F = 4, d = 8 in Fig. 6, forward recall is at its best, 0.350.
            Raise the depth to 20 and forward recall falls to 0.109 as the
            dense comb re-absorbs its own echo, while backward recall climbs
            to 0.637. Only backward recall keeps rising with depth.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="afc"
            label="The atomic frequency comb"
            caption="Top: the comb's absorption, teeth spaced Δ apart with width Δ/F. Bottom: recall efficiency against peak optical depth d. Forward recall (solid) peaks at d/F = 2 and stays below 54 %; at F = 4 its best is 0.350, at d = 8. Backward recall (dashed) keeps rising: 0.483 at d = 8 and 0.637 at d = 20. A higher finesse raises the tooth factor exp(−7/F²): 0.646 at F = 4."
          >
            <QmAfc />
          </Figure>

          <Takeaway>
            An AFC re-emits after 1/Δ with no inverting pulse. It holds
            about as many temporal modes as it has teeth: 100 MHz of comb
            with 1 MHz spacing holds about 100.
          </Takeaway>

          <Trap
            claim="An AFC is an on-demand memory."
            truth="The echo time 1/Δ is fixed when the comb is prepared. On-demand recall needs an extra step: a control pulse moves the excitation to a spin level before the echo and back when wanted, which also lengthens the storage."
          />
        </Rail>
        </Split>

        <Worked
          title="The best forward efficiency at F = 4"
          question="Find the best forward recall at finesse 4, and the depth that gives it."
          steps={[
            { do: 'The tooth factor is exp(−7/16) = 0.646.', why: 'Finite teeth dephase a little.' },
            { do: 'x² exp(−x) peaks at x = d/F = 2, where it is 4e⁻² = 0.541.', why: 'Differentiate: 2x − x² = 0.' },
            { do: 'So d = 8 and η = 0.541 × 0.646 = 0.350.', why: 'At d = 20, d/F = 5 and forward recall falls to 0.109.' },
          ]}
          answer={<p>35 % at d = 8. Backward recall at the same depth gives 48 %, and keeps improving with depth.</p>}
        />

        <SelfCheck
          question="You need a 5 µs delay from an AFC. What tooth spacing do you prepare?"
          answer="Δ = 1/(5 µs) = 200 kHz."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-dlcz') && (
      <Part
        id="part-dlcz"
        index={7}
        eyebrow="DLCZ"
        title="A memory that announces its own contents"
        lede="What if a memory made its own photon to store, and that photon told you the moment a storage succeeded?"
      >
        <Split>
        <Prose>
          <p>
            Duan, Lukin, Cirac and Zoller proposed in 2001 a repeater built
            from atomic ensembles. A weak <b>write</b> pulse on an ensemble in
            |1⟩ scatters, with small probability p, one Raman photon, the
            <b> Stokes</b> photon, and leaves one atom in |2⟩. Which atom is
            unknown, so the excitation is a <b>spin wave</b> shared by the
            whole ensemble. Detecting the Stokes photon heralds that a spin
            wave was written.
          </p>
          <p>
            Later a strong <b>read</b> pulse converts the spin wave into an
            <b> anti-Stokes</b> photon, emitted in a well-defined direction
            because the whole ensemble radiates in phase. If the Stokes
            photons from two ensembles are combined on a beam splitter
            before detection, a click cannot say which ensemble emitted:
            the two memories are now entangled.
          </p>
          <p>
            The price is purity. Pairs come with thermal statistics, so of
            the attempts that write anything a share p/(1 + p) wrote two or
            more excitations, which spoils the entanglement. The
            correlation between Stokes and anti-Stokes photons, 1 + 1/p for
            an ideal ensemble, measures this: 101 at p = 0.01, 21 at
            p = 0.05.
          </p>
          <p>
            Step p from 0.01 to 0.05 in Fig. 7 and watch the trade-off: the
            cross-correlation drops from 101 to 21 as the chance of writing
            two excitations at once climbs. Purity and rate pull against each
            other on the same slider.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="dlcz"
            label="The DLCZ trade-off between rate and purity"
            caption="Against the write probability p: the Stokes, anti-Stokes cross-correlation 1 + 1/p (solid) and the share of heralded attempts holding two or more excitations, p/(1 + p) (dashed). At p = 0.01 the correlation is 101, the multi-excitation share 0.0099, and a million attempts a second with detection efficiency 0.5 give 5,000 heralds a second."
          >
            <QmDlcz />
          </Figure>

          <Takeaway>
            DLCZ writes a heralded spin wave with a Stokes photon and reads it
            as an anti-Stokes photon. Small p keeps it pure and slow.
          </Takeaway>

          <RealWorld title="A cross-correlation above 2">
            Classical light cannot give a Stokes, anti-Stokes
            cross-correlation above 2 when each beam alone is thermal. A
            measured value well above 2 is the first test a DLCZ memory
            passes.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Choosing p"
          question="Compare p = 0.01 and p = 0.05 at a million attempts a second and detection efficiency 0.5."
          steps={[
            { do: 'Herald rate p × 0.5 × 10⁶: 5,000 and 25,000 per second.', why: 'Each attempt writes with probability p and the Stokes photon is seen half the time.' },
            { do: 'Multi-excitation share p/(1 + p): 0.0099 and 0.048.', why: 'Thermal statistics.' },
            { do: 'Cross-correlation 1 + 1/p: 101 and 21.', why: 'The measurable signature of the same error.' },
          ]}
          answer={<p>Five times the rate for about five times the error. Repeater protocols choose p near 0.01 and make up the rate with many modes.</p>}
        />

        <SelfCheck
          question="Why does the read-out anti-Stokes photon leave in a definite direction, when spontaneous emission from one atom goes everywhere?"
          answer="The spin wave carries the phase pattern of the write beams across the whole ensemble. All atoms radiate together, and their emissions add in phase only in one direction, set by phase matching. This collective enhancement is why ensembles are good memories."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-repeaters') && (
      <Part
        id="part-repeaters"
        index={8}
        eyebrow="What repeaters need"
        title="Efficiency, time and, above all, many modes"
        lede="Of a memory's six figures of merit, which matters most to a repeater? The cheapest way to shorten the wait is the one to watch."
      >
        <Split>
        <Prose>
          <p>
            Put the pieces together. A repeater memory must store for much
            longer than the classical communication time of the link it
            serves, 0.5 ms per 100 km and 5 ms for 1,000 km, and longer
            still while links are nested. Its efficiency multiplies every
            swap, so 90 % is a common target. Its fidelity sets the error of
            the final pairs, and its bandwidth must match the photon source.
          </p>
          <p>
            <b>Multimode capacity</b> is the lever that is easiest to pull.
            If a memory holds M modes, M attempts go out in each round, and
            the chance that at least one succeeds is 1 − (1 − p)<sup>M</sup>.{' '}
            With M = 100 and p = 0.05 that is almost certain, and the
            100 km pair wait drops from 14.9 ms to 0.506 ms. AFC memories in
            rare-earth crystals are attractive for exactly this reason:
            their capacity grows with the number of teeth, not with optical
            depth.
          </p>
          <p>
            No memory yet meets every target at once. Cold atom EIT has
            high efficiency and on-demand recall; rare-earth crystals have
            long storage and many modes; DLCZ heralds its own excitations.
            The next lesson builds a repeater from them.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            A repeater memory must store many times the link wait, with high
            efficiency, and as many modes as possible. Multimode capacity
            cuts the wait directly.
          </Takeaway>

          <RealWorld title="Six hours of coherence">
            In 2015 Zhong and colleagues reported a nuclear spin coherence
            time of about six hours in europium-doped yttrium orthosilicate,
            using dynamical decoupling. That was coherence, not a full
            photon in, photon out memory, but it shows how far storage can
            go.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="One hundred modes"
          question="With p = 0.05 per mode, how much do 100 modes shorten the 100 km pair wait?"
          steps={[
            { do: 'Per round: 1 − 0.95¹⁰⁰ = 0.994.', why: 'At least one of 100 independent attempts succeeds.' },
            { do: 'Rounds until both links: (3 − 2q)/(q(2 − q)) with q = 0.994, about 1.01.', why: 'Almost every round now succeeds on both sides.' },
            { do: 'Time: 1.01 × 0.5 ms = 0.506 ms.', why: 'The round time L0/c does not change.' },
          ]}
          answer={<p>From 14.9 ms to 0.506 ms, about 29 times shorter, with no change to the fibre or the detectors. The memory now needs to hold 100 modes but only for about a millisecond.</p>}
        />

        <SelfCheck
          question="A memory stores 1,000 modes for 10 µs. Is it useful for 100 km links?"
          answer="No. However many modes it has, it must hold the state for at least one round, 0.5 ms, before the herald can arrive. Storage time must first exceed L0/c; only then do modes help."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={9}
        eyebrow="The lesson on one page"
        title="Every claim, and what it rests on"
        lede="Nine claims, each next to the number or figure that supports it."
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
            A quantum memory turns a photon into a stored excitation and
            back. EIT does it on demand, an atomic frequency comb does it for
            many modes, and DLCZ heralds it. Repeaters need all three
            strengths at once.
          </Takeaway>

          <SelfCheck
            question="Which memory would you pick to store 100 time-bin modes for a fixed 1 µs, and why?"
            answer="An atomic frequency comb with 1 MHz tooth spacing: the echo time 1/Δ is 1 µs, and its multimode capacity scales with the number of teeth, so 100 MHz of comb holds about 100 modes."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has three benches: an EIT cloud where you set the control and read the window and the delay, an atomic frequency comb where you set the finesse and optical depth, and a repeater link where you set the length, the modes and the memory lifetime.</>}
        settled={[
          'Compute how long a repeater node waits for its neighbour.',
          'Name a memory\'s figures of merit and tell exponential decay from Gaussian dephasing.',
          'Explain EIT in a Λ system and read the transparency window.',
          'Compute the group delay and speed of slow light, and how a pulse is stopped.',
          'Explain why a plain photon echo fails for single photons.',
          'Compute atomic frequency comb efficiencies forward and backward.',
          'Describe DLCZ and its rate against purity trade-off.',
          'Say what a repeater needs from a memory.',
        ]}
        deferred={[
          {
            k: 'Where this goes next',
            v: <>Swapping and purifying entanglement between memories is <LessonLink id="quantum_repeaters" />. Networks of repeaters are <LessonLink id="quantum_networking" />.</>,
          },
          {
            k: 'Not covered',
            v: 'Gradient echo memories, Raman memories in warm vapour, single-atom and single-ion memories in cavities, solid-state spin memories such as nitrogen vacancy centres, and the full quantum treatment of the dark-state polariton.',
          },
          {
            k: 'Further reading',
            v: 'A. I. Lvovsky, B. C. Sanders and W. Tittel, Optical quantum memory, Nature Photonics 3, 706 (2009). M. Fleischhauer, A. Imamoglu and J. P. Marangos, Electromagnetically induced transparency, Rev. Mod. Phys. 77, 633 (2005). M. Afzelius, C. Simon, H. de Riedmatten and N. Gisin, Multimode quantum memory based on atomic frequency combs, Phys. Rev. A 79, 052329 (2009). L.-M. Duan, M. D. Lukin, J. I. Cirac and P. Zoller, Nature 414, 413 (2001). N. Sangouard, C. Simon, H. de Riedmatten and N. Gisin, Quantum repeaters based on atomic ensembles and linear optics, Rev. Mod. Phys. 83, 33 (2011).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
