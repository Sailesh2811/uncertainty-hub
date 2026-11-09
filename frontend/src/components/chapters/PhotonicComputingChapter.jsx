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
import PhotSplitter from './figures/PhotSplitter.jsx'
import PhotMesh from './figures/PhotMesh.jsx'
import PhotHom from './figures/PhotHom.jsx'
import PhotDualRail from './figures/PhotDualRail.jsx'
import PhotCz from './figures/PhotCz.jsx'
import PhotPermanent from './figures/PhotPermanent.jsx'
import PhotSampler from './figures/PhotSampler.jsx'
import PhotFusion from './figures/PhotFusion.jsx'
import './chapters.css'

/**
 * Linear Optics, KLM and Boson Sampling, the fifth lesson of the Quantum
 * Optics elective, after master_equation and before bosonic_codes. Modes and
 * photons come from field_quantisation, and the HOM dip with delay from
 * optical_coherence; this chapter links both rather than re-deriving them.
 *
 * Kinds of Qubits said photons do not interact and that their two-qubit
 * gates are probabilistic. This chapter shows why, with the optics written
 * out: modes and beam splitters, Hong-Ou-Mandel interference, dual-rail
 * qubits, the KLM scheme and the post-selected CZ, permanents and boson
 * sampling, and fusion-based computing. The complexity theory of sampling
 * belongs to complexity_classes and cluster states to
 * measurement_based_computing; both are linked, not repeated.
 *
 *  - 01 modes, B(θ), P(φ), meshes (Reck 1994, Clements 2016).
 *  - 02 HOM: Perm of the 2 by 2, the dip against overlap x.
 *  - 03 dual rail: B(θ) = R_y(2θ), P(φ) = R_z(φ), the Mach-Zehnder.
 *  - 04 KLM: 1/4, 1/16, teleportation n/(n + 1); the post-selected CZ, 1/9.
 *  - 05 permanents: the transition formula, Ryser, Valiant, determinants.
 *  - 06 boson sampling: Aaronson and Arkhipov; Jiuzhang, Borealis, spoofing.
 *  - 07 fusion: Bell measurement 1/2 (3/4 boosted), loss.
 *  - 08 recap.
 *
 * Every number comes from lib/quantum/photonics.js and is pinned in the
 * chapter test.
 */

const FIGURES = ['splitter', 'mesh', 'hom', 'dual-rail', 'cz', 'permanent', 'sampler', 'fusion']

const RECORD = [
  { k: 'Assumes', v: <>Modes and photons from <LessonLink id="field_quantisation" />, two-photon interference from <LessonLink id="optical_coherence" />, one-qubit gates and the Bloch sphere, and for part 07 the cluster states of <LessonLink id="measurement_based_computing" />.</> },
  { k: 'Figures', v: '8, each computed live from the linear optics it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: <>A linear optical network is an m by m unitary U on modes; a photon entering k leaves in j with amplitude U<sub>jk</sub>.</>, rests: 'B(θ) has reflectivity R = sin²θ; any U is m(m − 1)/2 beam splitters with phases (Reck 1994, Clements 2016). Figs. 1 and 2.' },
  { claim: 'Two identical photons on a 50:50 splitter always leave together.', rests: 'The coincidence amplitude is Perm(B) = T − R = 0. With overlap x the coincidence probability is T² + R² − 2TRx (Fig. 3).' },
  { claim: 'A dual-rail qubit is one photon in two modes, and one-qubit gates are splitters and phases.', rests: <>B(θ) = R<sub>y</sub>(2θ), P(φ) = R<sub>z</sub>(φ) up to a phase. A Mach-Zehnder sends |0⟩ to the Bloch vector (0, sin φ, −cos φ) (Fig. 4).</> },
  { claim: 'Two-qubit gates need extra photons and measurement.', rests: 'KLM (2001): sign gate 1/4, CZ 1/16, raised towards 1 by teleportation with n/(n + 1). The post-selected CZ succeeds with 1/9 (Fig. 5).' },
  { claim: <>The probability of an output pattern is |Perm U<sub>T,S</sub>|²/(Π s<sub>k</sub>! Π t<sub>j</sub>!).</>, rests: 'Permanents are #P-hard (Valiant 1979); Ryser needs about n·2ⁿ steps against n³ for a determinant (Fig. 6).' },
  { claim: 'Boson sampling is a sampling task believed hard for classical computers.', rests: 'Aaronson and Arkhipov (2011). Six modes, three photons: 56 patterns; identical and distinguishable photons differ by 0.364 in total variation (Fig. 7).' },
  { claim: 'Fusion-based computing joins small entangled states with probabilistic Bell measurements.', rests: 'A linear-optics Bell measurement succeeds with 1/2, 3/4 with ancillas. Loss is heralded, and η = 0.9 gives 0.405 per plain fusion (Fig. 8).' },
]

export default function PhotonicComputingChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('photonic_computing', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="photonic_computing"
        title="Linear Optics, KLM and Boson Sampling"
        lede="A photon is a good qubit carrier: it travels far and barely decoheres. It is a hard qubit to compute with, because two photons do not interact. This chapter writes out the optics that make photonic computing possible anyway: beam splitters, two-photon interference, gates that work by measurement, and a sampling problem built from permanents."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Write a beam splitter and a phase shifter as unitaries on modes, and say why any interferometer is built from them.</li>
            <li>Compute the Hong-Ou-Mandel coincidence probability from a permanent, for any overlap.</li>
            <li>Build one-qubit gates on a dual-rail qubit and read their Bloch rotation.</li>
            <li>Explain why two-qubit gates need measurement, and quote the success probabilities of the KLM and post-selected CZ gates.</li>
            <li>Compute output probabilities of n photons in m modes with permanents, and say why that is hard.</li>
            <li>Describe boson sampling and fusion-based computing, and the role photon loss plays in each.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-modes') && (
      <Part
        id="part-modes"
        index={1}
        eyebrow="Modes"
        title="Light travels in modes, and a beam splitter mixes two of them"
        lede="A mode is one way light can travel: one path, one polarisation, one frequency. Linear optics moves photons between modes without ever changing how many there are."
      >
        <Split>
        <Prose>
          <p>
            An optical mode is a single pattern of the electromagnetic field: a
            beam along one path with one polarisation, frequency and shape. Each
            mode can hold any number of photons. The state |n⟩ of a mode means it
            holds exactly n photons; |0⟩ is the empty mode, the vacuum. The{' '}
            <LessonLink id="field_quantisation" /> lesson derives modes and
            photon numbers from Maxwell&apos;s equations; here they are taken
            as given.
          </p>
          <p>
            Linear optics means beam splitters, phase shifters and mirrors. None
            of them creates or absorbs photons. Each one only redistributes
            amplitude among modes. For m modes, a linear optical network is
            described completely by an m by m unitary matrix U. The rule is
            simple to state: a photon that enters mode k leaves in mode j with
            amplitude U<sub>jk</sub>, the entry in row j and column k. So column
            k of U lists where a photon entering k can go.
          </p>
          <p>
            A beam splitter acts on two modes, a and b. In this chapter it is
          </p>
          <MathText value="B(\theta) \;=\; \begin{pmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{pmatrix}" display />
          <p>
            A photon entering a stays in a with amplitude cos θ and moves to b
            with amplitude sin θ. The probabilities are T = cos²θ, the
            transmissivity, and R = sin²θ, the reflectivity. At θ = 45° the
            splitter is 50:50. The minus sign matters: it is what makes B
            unitary, and it reappears in part 02. Other books choose different
            phases, for example i sin θ in both corners; the physics is the
            same up to phase shifters at the ports.
          </p>
          <p>
            A phase shifter acts on one mode. It delays the light by a fixed
            amount and multiplies that mode's amplitude by e<sup>iφ</sup>. On two
            modes with the shift on b it is P(φ) = diag(1, e<sup>iφ</sup>). A phase on its own
            changes no detection probability. It matters only when the mode is
            later mixed with another at a splitter.
          </p>
        </Prose>

        <Figure
          id="splitter"
          label="One photon, one splitter, one phase"
          caption="A photon enters mode a. Drag θ: the line thickness and the two numbers at the counters are the probabilities cos²θ and sin²θ, and the matrix below is P(φ)B(θ). Drag φ: the matrix entries in the second row change phase, but the two probabilities do not, because one photon at one splitter gives nothing for the phase to interfere with."
        >
          <PhotSplitter />
        </Figure>
        </Split>

        <Split>
        <Prose>
          <p>
            Larger networks are built from these two pieces. Reck, Zeilinger,
            Bernstein and Bertani showed in 1994 that every m by m unitary can be
            built from m(m − 1)/2 beam splitters, each between two neighbouring
            modes, plus phase shifters. Their proof is constructive. Each
            splitter clears one entry below the diagonal of U, and after all of
            them only a diagonal of phases is left. Their triangular layout has
            a depth of 2m − 3 splitters.
          </p>
          <p>
            Clements, Humphreys, Metcalf, Kolthammer and Walmsley (2016) found
            a rectangular layout with the same number of splitters and a depth
            of only m. Every path crosses about the same number of splitters, so
            loss is spread evenly, which is better on a real chip. Programmable
            photonic chips use this idea: a grid of tunable Mach-Zehnder
            interferometers, each one a splitter of adjustable reflectivity.
          </p>
          <p>
            The figure takes a random unitary apart into its cells and puts it
            back together. The rebuilt matrix agrees with the original to
            rounding error.
          </p>
        </Prose>

        <Figure
          id="mesh"
          label="Any interferometer is a mesh of splitters"
          caption={<>Left: the m modes as horizontal lines, and the two-mode cells that clear U, numbered in the order the decomposition finds them. Right: |U<sub>jk</sub>|², the probability that a photon entering column k leaves in row j, darker for larger. Change m: the number of cells is always m(m − 1)/2. Press New unitary: the cells change, the count does not, and the rebuilt matrix still matches.</>}
        >
          <PhotMesh />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A splitter and a six-mode mesh"
          question="(a) A splitter has θ = 30°. Find R and the chance a photon entering a leaves in each port. (b) How many splitters does a six-mode interferometer need, and how deep is it in each layout?"
          steps={[
            { do: '(a) R = sin²30° = 0.25, T = cos²30° = 0.75.', why: 'Amplitudes cos θ and sin θ.' },
            { do: 'So the photon stays in a with probability 0.75 and moves to b with 0.25.', why: 'One photon: the probabilities are R and T.' },
            { do: '(b) m(m − 1)/2 = 6 × 5 / 2 = 15 splitters.', why: 'One per entry below the diagonal.' },
            { do: 'Triangle depth 2m − 3 = 9; rectangle depth m = 6.', why: 'Reck 1994 against Clements 2016.' },
          ]}
          answer={<p>0.75 and 0.25; 15 splitters in either layout, 9 deep as a triangle and 6 deep as a rectangle.</p>}
        />

        <Rail>
          <Takeaway>
            A linear network on m modes is an m by m unitary U: a photon entering
            k leaves in j with amplitude U<sub>jk</sub>. B(θ) has R = sin²θ. Any U needs
            m(m − 1)/2 splitters plus phases.
          </Takeaway>

          <Trap
            claim="A phase shifter on one path changes where the photon is detected."
            truth="Alone it changes only the phase of an amplitude. It affects detection only after a later splitter mixes that mode with another."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A network only moves photons between modes. Why does that mean an m-mode network is fully described by an m by m matrix, however many photons enter?"
          answer={<>Each photon is routed by the same amplitudes U<sub>jk</sub> whatever the other photons do, because linear optics has no photon-photon interaction. The many-photon behaviour follows from U, as part 05 shows; it needs no extra parameters.</>}
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-hom') && (
      <Part
        id="part-hom"
        index={2}
        eyebrow="Two-photon interference"
        title="Two identical photons on a 50:50 splitter leave together"
        lede="Send one photon into each input of a balanced splitter. Detectors on the two outputs never fire together, provided the photons are identical."
      >
        <Split>
        <Prose>
          <p>
            Put one photon in a and one in b, and ask for the chance of one
            photon in each output, called a coincidence. There are two ways to
            get it. Both photons stay in their own mode, with amplitude
            B<sub>aa</sub>B<sub>bb</sub> = cos θ · cos θ = T. Or both cross
            over, with amplitude B<sub>ab</sub>B<sub>ba</sub> = (−sin θ)(sin θ)
            = −R. Here B<sub>ba</sub> is the amplitude to go from a to b, by the
            row and column rule above.
          </p>
          <p>
            For identical photons the two histories end in the same final state,
            so their amplitudes add before squaring. The sum is
          </p>
          <MathText value="B_{aa}B_{bb} + B_{ab}B_{ba} \;=\; T - R" display />
          <p>
            This sum of products, with every sign positive, is the permanent of
            the 2 by 2 matrix. At 50:50, T = R = ½, so the amplitude is zero.
            The photons never leave in separate ports. Both leave together,
            half the time in a and half in b. Hong, Ou and Mandel measured this
            in 1987, and the effect carries their name.
          </p>
          <p>
            Photons that differ in some other property, such as arrival time,
            colour or polarisation, can be told apart in principle. Then the two
            histories end in different final states and do not interfere. The
            probabilities add instead: T² + R², which is ½ at 50:50.
          </p>
          <p>
            Real photons are partly alike. Let x = |⟨ψ₁|ψ₂⟩|² be the overlap of
            their internal states, 1 for identical and 0 for fully
            distinguishable. The coincidence probability is then
          </p>
          <MathText value="P_{\text{c}} \;=\; T^2 + R^2 - 2TR\,x" display />
          <p>
            Delaying one photon by δ lowers x. For photons with a Gaussian time
            profile, x = e<sup>−(δ/τ<sub>c</sub>)²</sup>, where τ<sub>c</sub>,{' '}
            the coherence time, is set by the length of the photon. Plotting
            P<sub>c</sub> against δ gives a dip, the Hong-Ou-Mandel dip. Its
            depth measures how identical the photons are, which is how photon
            sources are tested. The <LessonLink id="optical_coherence" /> lesson
            derives the same dip from the coherence functions of the two
            photons; this part needs only the two histories.
          </p>
        </Prose>

        <Figure
          id="hom"
          label="The Hong-Ou-Mandel dip"
          caption={<>The curve is P<sub>c</sub>, the chance of one photon in each output, against the delay δ between the photons, in coherence times. Far from δ = 0 the photons are distinguishable and P<sub>c</sub> = T² + R². At δ = 0 and R = 0.5 it falls to zero. Move R away from 0.5: the dip no longer reaches zero, because T − R is no longer zero.</>}
        >
          <PhotHom />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Coincidences at three settings"
          question={<>Find P<sub>c</sub> for (a) a 50:50 splitter and identical photons, (b) 50:50 with overlap x = 0.8, (c) R = 0.3 with identical photons, and the dip visibility at R = 0.3.</>}
          steps={[
            { do: <>(a) Perm = T − R = 0, so P<sub>c</sub> = 0.</>, why: 'The two histories cancel.' },
            { do: <>(b) At 50:50, T² + R² = 0.5 and 2TR = 0.5, so P<sub>c</sub> = 0.5 − 0.5 × 0.8 = 0.1.</>, why: <>P<sub>c</sub> = T² + R² − 2TRx.</> },
            { do: <>(c) Perm = 0.7 − 0.3 = 0.4, so P<sub>c</sub> = 0.4² = 0.16. Far from the dip, T² + R² = 0.49 + 0.09 = 0.58.</>, why: 'Identical photons at the dip, distinguishable ones far from it.' },
            { do: 'Visibility (0.58 − 0.16)/0.58 = 0.724.', why: 'The relative depth of the dip.' },
          ]}
          answer={<p>0, 0.1 and 0.16. Only a balanced splitter gives a dip that reaches zero; at R = 0.3 the dip has visibility 0.724 even for perfect photons.</p>}
        />

        <Rail>
          <Takeaway>
            Coincidence amplitude = Perm of the 2 by 2 = T − R. At 50:50 it is
            zero. With overlap x, P<sub>c</sub> = T² + R² − 2TRx: 0 for identical
            photons, ½ for distinguishable ones.
          </Takeaway>

          <Trap
            claim="The photons bounce off each other at the splitter."
            truth="They do not interact at all. The bunching is interference between two histories with opposite amplitudes, and it vanishes as soon as the photons are distinguishable."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="If two identical fermions met at a 50:50 splitter, what would happen?"
          answer="Fermion amplitudes subtract: the coincidence amplitude is the determinant, T + R = 1 in size. Two fermions always leave in separate ports, the opposite of photons. Part 05 returns to this."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-dual-rail') && (
      <Part
        id="part-dual-rail"
        index={3}
        eyebrow="Dual rail"
        title="A qubit is one photon in two modes"
        lede="Put exactly one photon in a pair of modes. Which mode it is in is a qubit, and a splitter and a phase are all a one-qubit gate needs."
      >
        <Split>
        <Prose>
          <p>
            A dual-rail qubit uses two modes and exactly one photon. The photon
            in mode 0 is the state |0⟩; the photon in mode 1 is |1⟩. A general
            state α|0⟩ + β|1⟩ is one photon whose amplitude is split between the
            two modes. The two modes can be two paths on a chip, two
            polarisations of one beam (horizontal and vertical), or two time
            bins.
          </p>
          <p>
            With one photon, the network acts on the qubit's two amplitudes
            directly: the vector (α, β) is multiplied by the 2 by 2 matrix. So
            the two optical elements are qubit gates:
          </p>
          <ul>
            <li>B(θ) is exactly R<sub>y</sub>(2θ), a rotation by 2θ about the y axis of the Bloch sphere.</li>
            <li>P(φ) is R<sub>z</sub>(φ) up to a global phase, a rotation by φ about z.</li>
          </ul>
          <p>
            Rotations about y and z make every one-qubit gate, by the Euler
            decomposition of <LessonLink id="single_gates" />. One-qubit gates
            on photons are therefore easy and almost noiseless. Their errors
            are small calibration errors in θ and φ, and loss.
          </p>
          <p>
            The standard circuit is the Mach-Zehnder interferometer: a 50:50
            splitter, a phase φ on one arm, and a second 50:50 splitter. Started
            in |0⟩, it gives the Bloch vector (0, sin φ, −cos φ), so the photon
            reaches the mode 0 detector with probability sin²(φ/2). At φ = 0
            the photon always leaves in mode 1; at φ = 180° always in mode 0.
          </p>
        </Prose>

        <Figure
          id="dual-rail"
          label="A Mach-Zehnder interferometer is a one-qubit gate"
          caption="The photon starts in mode 0, the state |0⟩. The circle on the right is the y-z plane of the Bloch sphere, |0⟩ at the top. Drag φ: the output point moves round the circle as (sin φ, −cos φ), and the mode 0 detector fires with probability sin²(φ/2). At φ = 90° the photon is in an equal superposition, Bloch (0, 1, 0)."
        >
          <PhotDualRail />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Reading gates off the optics"
          question="(a) A single splitter with θ = 30° acts on |0⟩. Find P(|0⟩) and the Bloch vector. (b) A Mach-Zehnder has φ = 90°. Find the Bloch vector and P(mode 0)."
          steps={[
            { do: <>(a) B(30°) = R<sub>y</sub>(60°). |0⟩ becomes cos 30°|0⟩ + sin 30°|1⟩.</>, why: <>B(θ) = R<sub>y</sub>(2θ).</> },
            { do: 'P(|0⟩) = cos²30° = 0.75; Bloch (sin 60°, 0, cos 60°) = (0.866, 0, 0.5).', why: 'A y rotation tilts towards +x.' },
            { do: '(b) (0, sin 90°, −cos 90°) = (0, 1, 0).', why: 'The Mach-Zehnder formula.' },
            { do: 'P(mode 0) = sin²45° = 0.5.', why: 'P = (1 + z)/2.' },
          ]}
          answer={<p>(a) 0.75 and (0.866, 0, 0.5). (b) (0, 1, 0) and 0.5: the state (|0⟩ + i|1⟩)/√2 up to a global phase.</p>}
        />

        <Rail>
          <Takeaway>
            Dual rail: one photon in two modes. B(θ) = R<sub>y</sub>(2θ) and
            P(φ) = R<sub>z</sub>(φ), so every one-qubit gate is splitters and
            phases. A Mach-Zehnder sends |0⟩ to the Bloch vector (0, sin φ, −cos φ).
          </Takeaway>

          <RealWorld title="Polarisation is dual rail too">
            A wave plate rotates polarisation, and a polarising beam splitter
            sends horizontal and vertical light to two paths. Many photonic
            experiments encode the qubit in polarisation and convert to paths
            only where a gate needs it.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A dual-rail detector finds no photon in either mode. What happened to the qubit?"
          answer="The photon was lost. The state left the qubit space altogether, which the detectors reveal: loss is an error you can see, an erasure, rather than a silent change of the qubit."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-klm') && (
      <Part
        id="part-klm"
        index={4}
        eyebrow="KLM"
        title="Photons do not interact, so a two-qubit gate is made by measuring"
        lede="Linear optics alone cannot make one photon's path depend on another's. Extra photons and detectors can, if you accept a gate that sometimes fails and tells you so."
      >
        <Split>
        <Prose>
          <p>
            A CZ gate gives a phase −1 to |11⟩ and leaves the other three basis
            states alone. On dual-rail qubits |11⟩ is one photon in the control's
            mode 1 and one in the target's mode 1. Producing the −1 needs the
            two photons to affect each other. A unitary on modes cannot do that,
            because it routes each photon by the same matrix whatever the other
            does.
          </p>
          <p>
            Knill, Laflamme and Milburn showed in 2001 that measurement
            supplies what interaction cannot. Their building block is the
            nonlinear sign gate. It acts on one mode holding 0, 1 or 2 photons
            and flips the sign of the two-photon term. It uses extra photons,
            called ancillas, a small interferometer and photon counters. When
            the counters show a particular pattern, which happens with
            probability 1/4, the sign flip has been applied. Otherwise it has
            failed, and the counters say so. A gate of this kind is called
            heralded.
          </p>
          <p>
            Two sign gates, inside a Mach-Zehnder arrangement that makes the two
            1 modes interfere as in part 02, give a CZ. Both must succeed, so
            the basic CZ works with probability 1/16.
          </p>
          <p>
            A gate that fails 15 times in 16 cannot be used in a long circuit.
            KLM's second idea fixes this with teleportation. The gate is applied
            in advance to an entangled resource state, and the qubits are then
            teleported through it. A failure now destroys only a prepared
            resource, which can be made again. With n stages of ancillas, each
            teleportation succeeds with probability n/(n + 1), so the gate can
            be made as reliable as needed, at a large cost in photons.
          </p>
          <p>
            A simpler scheme is used in experiments. Ralph, Langford, Bell and
            White, and independently Hofmann and Takeuchi, proposed a CZ made
            of three splitters (both papers were posted in 2001 and published
            in 2002). The two 1 modes meet at a
            splitter that keeps each photon in its own rail with probability
            1/3. The two 0 modes each pass a splitter of the same kind into an
            empty mode, so every path is weakened equally. Keep only the runs
            with one photon in the control rails and one in the target rails.
            In those runs the gate is (1/3)·CZ for every input. The |11⟩ amplitude
            is a permanent, 1/3 − 2/3 = −1/3, which supplies the minus sign. The
            success probability is (1/3)² = 1/9. O'Brien, Pryde, White, Ralph and
            Branning demonstrated a CNOT of this kind in 2003.
          </p>
        </Prose>

        <Figure
          id="cz"
          label="The post-selected CZ, computed"
          caption="Choose an input. The table is computed from the six-mode interferometer: the amplitude of each output given one photon in the control rails and one in the target rails. Every input stays where it is with amplitude 1/3, and |11⟩ picks up the minus sign. The bars compare success probabilities: 1/16 for the basic KLM CZ, 1/9 here, and (n/(n + 1))² for a CZ built from two teleportations with n stages each."
        >
          <PhotCz />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="What each scheme costs"
          question="Compare the success probabilities of (a) the basic KLM CZ, (b) the post-selected CZ, (c) a CZ from two teleportations with n = 9 stages each."
          steps={[
            { do: '(a) Two sign gates at 1/4 each: 1/16 = 0.0625.', why: 'Both must succeed.' },
            { do: '(b) Amplitude 1/3 on every input: (1/3)² = 1/9 ≈ 0.111.', why: 'The |11⟩ amplitude is 1/3 − 2/3 = −1/3.' },
            { do: '(c) Each teleportation 9/10, so (9/10)² = 0.81.', why: 'n/(n + 1) per teleportation.' },
          ]}
          answer={<p>0.0625, 0.111 and 0.81. The post-selected gate is the simplest, but its failure is found only by detecting the output photons, which destroys them; the teleported gate heralds success in advance, at the price of many more photons.</p>}
        />

        <Rail>
          <Takeaway>
            Two-qubit photonic gates use ancilla photons and measurement. KLM
            (2001): sign gate 1/4, CZ 1/16, made near deterministic by
            teleportation. The post-selected CZ of 2002 succeeds with 1/9.
          </Takeaway>

          <Trap
            claim="A 1/9 gate is just a noisy CZ that is right one time in nine."
            truth="When it succeeds it is an exact CZ. The other runs are not wrong answers; they are failures you can see in the detector counts and discard."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why is post-selection not enough for a large computation?"
          answer={<>Post-selection keeps the runs where every gate worked, and it can only check that by detecting the photons at the end. With g gates each at 1/9 the kept fraction is (1/9)<sup>g</sup>, which vanishes for a long circuit. Heralded gates, teleportation and fusion turn failure into something a computation can recover from.</>}
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-permanents') && (
      <Part
        id="part-permanents"
        index={5}
        eyebrow="Permanents"
        title="With many photons, every probability is a permanent"
        lede="Part 02 summed two histories. With n photons there are up to n! histories, and their sum has a name."
      >
        <Split>
        <Prose>
          <p>
            Describe the input by its occupation pattern
            S = (s<sub>1</sub>, …, s<sub>m</sub>), the number of photons in each
            input mode, and the output by T = (t<sub>1</sub>, …, t<sub>m</sub>).
            Build the n by n matrix U<sub>T,S</sub> by taking row j of U
            t<sub>j</sub> times and column k of U s<sub>k</sub> times. Then
          </p>
          <MathText value="P(T \mid S) \;=\; \frac{\bigl|\operatorname{Perm} U_{T,S}\bigr|^2}{\prod_k s_k!\,\prod_j t_j!}" display />
          <p>
            The permanent of an n by n matrix A is the determinant formula with
            every sign made positive: the sum, over all n! ways to pair rows with
            columns, of the product of the paired entries. Each term is one
            history, one assignment of photons to outputs. The factorials
            correct for counting the same history more than once when a mode
            holds several photons.
          </p>
          <p>
            Distinguishable photons do not interfere, so their probability is
            Perm(|U<sub>T,S</sub>|²)/Π t<sub>j</sub>!, where the squares are
            taken entry by entry: a permanent of non-negative numbers. For
            identical fermions the signs alternate, and the amplitude is
            det U<sub>T,S</sub>.
          </p>
          <p>
            The difference in sign is a difference in cost. A determinant takes
            about n³ steps by Gaussian elimination. No such shortcut is known
            for the permanent. Valiant proved in 1979 that computing it exactly
            is #P-hard, as hard as counting the solutions of any NP problem. The
            fastest general exact method is still close to Ryser's formula of
            1963:
          </p>
          <MathText value="\operatorname{Perm} A = (-1)^n \sum_{S} (-1)^{|S|} \prod_{i=1}^{n} \sum_{j \in S} a_{ij}" display />
          <p>
            Here S runs over every subset of the columns 1 to n (it is not the
            input pattern above), |S| is the number of columns in it, and
            a<sub>ij</sub> is the entry of A in row i and column j.
 The formula
            sums over the 2ⁿ subsets of columns instead of the n! pairings.
            Visiting the subsets in an order where each differs from the last by
            one column, it takes about n·2ⁿ steps. At n = 30 that is 3.2 × 10¹⁰ steps; at n = 50,
            5.6 × 10¹⁶. A determinant of size 50 takes about 125,000.
          </p>
        </Prose>

        <Figure
          id="permanent"
          label="Bosons, distinguishable particles and fermions in the same network"
          caption="A photon enters every input of the chosen network; the bars give the chance of exactly one particle in every output, for identical bosons |Perm U|², distinguishable particles Perm(|U|²), and identical fermions |det U|². The 50:50 splitter is the HOM case: 0, 0.5 and 1. The three-mode Fourier network gives 1/3, 2/9 and 1. The note underneath compares operation counts."
        >
          <PhotPermanent />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Two permanents by hand"
          question={<>(a) Find Perm and det of [[1, 2], [3, 4]]. (b) Three photons enter a three-mode Fourier network F, with F<sub>jk</sub> = ω<sup>jk</sup>/√3 and ω = e<sup>2πi/3</sup>. Perm F = −1/√3. Find the chance of one photon in each output, for identical and distinguishable photons.</>}
          steps={[
            { do: '(a) Perm = 1·4 + 2·3 = 10; det = 1·4 − 2·3 = −2.', why: 'Same products, different signs.' },
            { do: '(b) Identical: |Perm F|² = 1/3.', why: <>All s<sub>k</sub> and t<sub>j</sub> are 1, so no factorials.</> },
            { do: <>Distinguishable: every |F<sub>jk</sub>|² = 1/3, so Perm(|F|²) = 3! × (1/3)³ = 2/9.</>, why: 'Six pairings, each of weight 1/27.' },
          ]}
          answer={<p>10 and −2; then 1/3 ≈ 0.333 for identical photons against 2/9 ≈ 0.222 for distinguishable ones. The Fourier network also forbids 6 of its 10 output patterns outright for identical photons, which distinguishable ones reach freely.</p>}
        />

        <Rail>
          <Takeaway>
            P(T | S) = |Perm U<sub>T,S</sub>|²/(Π s<sub>k</sub>! Π t<sub>j</sub>!).
            Permanents are #P-hard (Valiant 1979); Ryser takes about n·2ⁿ
            steps. Fermions use the determinant, which takes about n³.
          </Takeaway>

          <Trap
            claim="Photons compute permanents, so a photonic device solves #P-hard problems."
            truth="The device only samples outputs whose probabilities are permanents. Estimating one probability from samples to useful precision would take far too many runs for a typical pattern, so no permanent is read off."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why does the determinant win for fermions when the permanent is so hard?"
          answer="The alternating signs let row operations change the matrix without changing the determinant, so Gaussian elimination reduces it to a triangle in about n³ steps. Row operations change a permanent, so that shortcut does not exist for bosons."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-boson-sampling') && (
      <Part
        id="part-boson-sampling"
        index={6}
        eyebrow="Boson sampling"
        title="A task built to be hard for classical computers"
        lede="Send n photons through a random interferometer and record where they come out. Doing this is easy for light, and believed hard to imitate."
      >
        <Split>
        <Prose>
          <p>
            Boson sampling was proposed by Aaronson and Arkhipov in 2011. Put
            one photon in each of the first n modes of an m-mode interferometer,
            with U chosen at random, and count photons at the outputs. Each run
            gives one output pattern T, drawn with probability
            |Perm U<sub>T,S</sub>|², divided by Π t<sub>j</sub>! when photons
            share a mode.
            The task is to produce such samples.
          </p>
          <p>
            The number of possible patterns grows fast. n photons in m modes can
            be arranged in C(m + n − 1, n) ways: 56 for three photons in six
            modes, 330 for four in eight. The theory takes m much larger than
            n², and then most runs put at most one photon in each mode. There
            are C(m, n) such collision-free patterns.
          </p>
          <p>
            Aaronson and Arkhipov proved that an efficient classical algorithm
            that samples the exact distribution would have a consequence
            complexity theorists believe false: a collapse of the polynomial
            hierarchy. For approximate sampling, the version an experiment can
            hope to do, the argument relies on two further conjectures about
            permanents of random Gaussian matrices. The complexity side,
            including what a sampling advantage proves and what it does not, is
            the subject of <LessonLink id="complexity_classes" />.
          </p>
          <p>
            Boson sampling is not a universal computer. It needs no two-qubit
            gates and no measurement-dependent control, only single photons, a
            fixed interferometer and detectors. That is why it was an early
            target for a photonic demonstration.
          </p>
        </Prose>

        <Figure
          id="sampler"
          label="A boson sampler you can run"
          caption="Bars: the exact probabilities of the twelve likeliest patterns for identical photons, each from a permanent. Hollow squares: the same patterns for distinguishable photons. Cyan ticks: frequencies in 1,000 seeded samples, which scatter around the bars. Identical photons pile into fewer, bunched patterns: at m = 6, n = 3, seed 1, the chance that no two photons share a mode is 0.314, against 0.581 for distinguishable ones."
        >
          <PhotSampler />
        </Figure>
        </Split>

        <Split>
        <Prose>
          <p>
            The experiments that followed changed the input. Gaussian boson
            sampling, proposed by Hamilton and coauthors in 2017, sends squeezed
            light instead of single photons, which is easier to make in large
            numbers; its probabilities are hafnians, a relative of the
            permanent.
          </p>
          <p>
            Zhong and coauthors (2020) reported Jiuzhang, a Gaussian boson
            sampler with a fixed interferometer of 100 modes and up to 76
            detected photons in a run. Madsen and coauthors (2022) reported
            Borealis, which encodes 216 modes in time bins and mixes them with
            programmable loops of fibre delay. Both groups estimated that a
            classical supercomputer would need an impractically long time to
            produce samples like theirs, and both claimed a quantum
            computational advantage.
          </p>
          <p>
            Those claims have been debated. The main weakness is photon loss:
            a sampler that loses most of its photons produces a distribution
            closer to one a classical computer can imitate. Later classical
            algorithms exploited loss and other imperfections to reproduce
            some benchmark statistics of these experiments; one example is the
            2024 work of Oh, Liu, Alexeev, Fefferman and Jiang. The contest
            between experiments and classical spoofing algorithms is still
            open, and it is part of how claims of quantum advantage are tested.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Boson sampling draws patterns with probabilities given by
            |Perm U<sub>T,S</sub>|².
            Exact classical sampling would collapse the polynomial hierarchy
            (Aaronson and Arkhipov 2011). Experiments use Gaussian inputs; loss
            is the opening classical spoofers use.
          </Takeaway>

          <Trap
            claim="A larger boson sampler that loses more photons is still more advantageous."
            truth="Loss pushes the output towards distributions classical algorithms can imitate. Beyond some loss rate a bigger sampler proves less, not more."
          />
        </Rail>
        </Split>

        <Worked
          title="Counting and comparing"
          question="Six modes, three photons, seeded interferometer 1. How many patterns, how many collision free, and how far apart are the identical and distinguishable predictions?"
          steps={[
            { do: 'C(6 + 3 − 1, 3) = C(8, 3) = 56 patterns.', why: 'Photons placed in modes with repeats.' },
            { do: 'C(6, 3) = 20 have at most one photon per mode.', why: 'Choose three different modes.' },
            { do: 'Collision free: 0.314 identical, 0.581 distinguishable.', why: 'Sum of the permanent probabilities over those 20.' },
            { do: 'Total variation distance ½ Σ |p − q| = 0.364.', why: 'Over all 56 patterns.' },
          ]}
          answer={<p>56, 20, and 0.364. Bunching is the first signature a lab checks: identical photons share modes far more often than distinguishable ones.</p>}
        />

        <SelfCheck
          question="A boson sampler's histogram matches the distinguishable-photon prediction closely. What does that suggest about the experiment?"
          answer="That the photons are not interfering: they are distinguishable in time, colour or polarisation, or the source emits poorly matched photons. The quantum feature, bunching from permanents, is missing, and so is any claim to hardness."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-fusion') && (
      <Part
        id="part-fusion"
        index={7}
        eyebrow="Fusion"
        title="Small entangled states, joined by measurements that may fail"
        lede="Instead of running gates on long-lived qubits, a photonic computer can make many small entangled states and measure them into one large one."
      >
        <Split>
        <Prose>
          <p>
            Photons are good at flying and bad at waiting. They cannot be stored
            for long, and every gate on them is a measurement anyway. Both facts
            point to the model of <LessonLink id="measurement_based_computing" />:
            prepare a large entangled state, then compute by measuring one
            qubit at a time.
          </p>
          <p>
            The joining step is a Bell measurement, a measurement that projects
            two qubits onto one of the four Bell states Φ+, Φ−, Ψ+, Ψ−. Done on
            one qubit from each of two entangled states, it fuses them into one
            larger state. Browne and Rudolph (2005) called this operation fusion.
          </p>
          <p>
            With linear optics a Bell measurement is a pair of splitters and four
            counters. Mix mode 0 of one qubit with mode 0 of the other on a 50:50
            splitter, and the same for the two 1 modes. For Φ+ and Φ− both
            photons meet at the same splitter, bunch as in part 02, and give the
            same patterns, so the two cannot be told apart. Ψ+ and Ψ− give
            patterns of their own. For a random Bell state the measurement
            succeeds half the time. Calsamiglia and Lütkenhaus showed in 2001
            that 1/2 is the best possible with linear optics and no extra
            photons. With an ancilla Bell pair the success rises to 3/4 (Grice
            2011).
          </p>
          <p>
            Fusion-based quantum computing builds a computer from this. It was
            set out by Bartolucci et al., Nature Communications 2023 (arXiv
            2101.09310).

 Small resource states of a few photons
            are made over and over. Fusions join them into a large network whose
            structure is chosen so that failed fusions and lost photons act like
            errors of a topological error-correcting code, and are corrected.
          </p>
          <p>
            The main error is loss. A fusion needs both its photons; with
            transmission η per photon both arrive with probability η². A lost
            photon is heralded, since a counter that should have clicked stays
            silent, and an error whose position is known is easier to correct
            than one that is hidden.
          </p>
        </Prose>

        <Figure
          id="fusion"
          label="A Bell measurement with splitters, and the photons it needs"
          caption="The table is computed from the optics: for each Bell state, the probability of each pattern of counts. Φ+ and Φ− share all their patterns, so they cannot be told apart; Ψ+ and Ψ− each have patterns no other state gives, in bold. Average success: 0.5. Below, set the per photon transmission η: at 0.9 both photons arrive with 0.81 and a plain fusion succeeds with 0.405."
        >
          <PhotFusion />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Fusion with loss"
          question="Each photon reaches its detector with η = 0.9. Find the chance a plain fusion succeeds, a boosted one, and ten plain fusions in a row."
          steps={[
            { do: 'Both photons arrive: 0.9² = 0.81.', why: 'Independent losses.' },
            { do: 'Plain: 0.81 × 1/2 = 0.405. Boosted: 0.81 × 3/4 = 0.6075.', why: 'Success given arrival.' },
            { do: 'Ten plain in a row: 0.405¹⁰ ≈ 1.2 × 10⁻⁴.', why: 'Each must succeed.' },
          ]}
          answer={<p>0.405, 0.6075 and about 1.2 × 10⁻⁴. A computation therefore cannot require every fusion to work; the fusion network is designed so that a failed fusion is an error the code corrects.</p>}
        />

        <Rail>
          <Takeaway>
            A linear-optics Bell measurement succeeds with 1/2, 3/4 with
            ancillas. Fusion-based computing joins small resource states by such
            measurements and treats failures and loss as correctable, heralded
            errors.
          </Takeaway>

          <RealWorld title="What the hardware needs">
            Single photon sources that emit identical photons on demand,
            low-loss chips and fibre, and detectors that count photons with high
            efficiency, such as superconducting nanowire detectors. Each loss in
            the chain multiplies in, which is why loss sets the engineering
            budget.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why does a photonic architecture prefer measurement-based computing to the circuit model?"
          answer="Every entangling operation on photons is a measurement anyway, and photons cannot be stored for long. Measurement-based computing asks only for a large entangled state made quickly and then measured, which suits a source that makes fresh photons all the time."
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
        lede="Seven claims, each next to the formula or figure that supports it."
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
              {RECAP.map((r, i) => (
                <tr key={i}>
                  <th scope="row">{r.claim}</th>
                  <td>{r.rests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Rail>
          <Takeaway>
            Linear optics is a unitary on modes. Identical photons interfere as
            permanents. One-qubit gates are free; two-qubit gates and fusions
            cost photons and succeed by measurement; loss is the error that
            matters most.
          </Takeaway>

          <SelfCheck
            question="In one sentence: why are permanents both the obstacle and the opportunity of photonic computing?"
            answer="The same many-photon interference that makes output probabilities permanents, too hard to compute classically, is what boson sampling exploits, while the absence of any interaction beyond that interference is why universal gates need measurement and extra photons."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below runs a beam splitter with partly distinguishable photons, a boson sampler with exact permanents, and a dual-rail gate. The next lesson, <LessonLink id="bosonic_codes" />, keeps light but uses one mode differently: a qubit hidden in the many photon states of a single oscillator. A related project, the <Link to="/projects/cluster-state-mbqc" className="lesson-link">cluster state project</Link>, computes by measurement alone.</>}
        settled={[
          'Write splitters and phases as unitaries on modes, and count the splitters a network needs.',
          'Compute Hong-Ou-Mandel coincidences from a permanent, for any overlap.',
          'Build one-qubit dual-rail gates and read their Bloch rotation.',
          'Quote the KLM and post-selected CZ success probabilities and say why they are below 1.',
          'Compute output probabilities of n photons in m modes with permanents.',
          'Describe boson sampling, its experiments and their dispute, and fusion with loss.',
        ]}
        deferred={[
          {
            k: 'Squeezed light and continuous variables',
            v: 'Gaussian boson sampling and some photonic architectures use squeezed states of the field rather than single photons. Their probabilities are hafnians, and their qubits can be GKP states, the subject of the next lesson.',
          },
          {
            k: 'Photon sources',
            v: 'Heralded sources based on spontaneous parametric down-conversion, and quantum dot sources, each trade brightness, purity and indistinguishability. The HOM dip of part 02 is how that last property is measured.',
          },
          {
            k: 'Photons between machines',
            v: <>Photons are also how separate quantum processors and network nodes are linked, through the same Bell measurement used for fusion. See <LessonLink id="quantum_repeaters" /> and <LessonLink id="qubit_modalities" /> for the platform comparison.</>,
          },
          {
            k: 'Further reading',
            v: 'Kok et al., Linear optical quantum computing with photonic qubits, Rev. Mod. Phys. 79, 135 (2007), the review. Knill, Laflamme and Milburn, Nature 409, 46 (2001). Reck et al., Phys. Rev. Lett. 73, 58 (1994), and Clements et al., Optica 3, 1460 (2016), for meshes. Aaronson and Arkhipov, The computational complexity of linear optics, Theory of Computing 9, 143 (2013). Bartolucci et al., Fusion-based quantum computation, Nature Communications 14, 912 (2023). Gerry and Knight, Introductory Quantum Optics, on beam splitters and HOM interference.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
