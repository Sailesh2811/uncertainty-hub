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
  Row,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import PhaseWheel from './figures/PhaseWheel.jsx'
import DftMatrix from './figures/DftMatrix.jsx'
import ProductForm from './figures/ProductForm.jsx'
import BinaryFraction from './figures/BinaryFraction.jsx'
import QftCircuit from './figures/QftCircuit.jsx'
import GateCount from './figures/GateCount.jsx'
import NotAnFFT from './figures/NotAnFFT.jsx'
import PeriodPeaks from './figures/PeriodPeaks.jsx'
import ApproximateQft from './figures/ApproximateQft.jsx'
import FourierRecap from './figures/FourierRecap.jsx'
import './chapters.css'

/**
 * The Quantum Fourier Transform, the fifth intermediate chapter.
 *
 * This is the hardest chapter in the track so far, and the difficulty is not
 * the mathematics. It is that the reader almost certainly arrives with a
 * definite belief that is false: that the QFT is an exponentially faster FFT.
 * That belief is not silly. It is what the gate count appears to say, and it
 * is what most short accounts imply by putting n^2 next to N log N without
 * mentioning that they are prices for different jobs.
 *
 * So the chapter is built to install the correction before the reader can
 * finish forming the belief, and then to give them the thing that is actually
 * true in its place.
 *
 * The order that follows from that:
 *
 *  - Part 01 opens on the output rather than the circuit. Every amplitude has
 *    the same magnitude, so a measurement is uniformly random and the answer is
 *    entirely in the phases. A reader who has that fact first cannot form the
 *    "read off the spectrum" picture at all.
 *  - Part 03 is the load bearing identity and it is deliberately early. The
 *    output is a product state with no entanglement anywhere in it. Everything
 *    about the circuit follows, and a reader who meets the triangle of
 *    rotations before this has no way to see why it works.
 *  - Part 07 is the correction, stated as two shut doors with the costs on
 *    screen. It comes immediately after the gate count in part 06, because
 *    that is the moment the false belief forms.
 *  - Part 08 is the replacement. The transform turns a period into a position,
 *    which is a use that never asks for the amplitudes and therefore walks
 *    between both shut doors. Without part 08 the chapter is purely negative
 *    and the reader is left wondering why anyone built it.
 *
 * The figures run on lib/quantum/simulator.js through registerMath.js, and the
 * circuit itself is imported from lib/quantum/qft.js rather than rewritten:
 * the lesson lab at the foot of this page runs that same module, so the
 * chapter and the lab cannot drift. figures/fourier.js is only the conversion
 * plus the arithmetic the circuit does not supply.
 *
 * Voice: as the rest of the course. Short sentences, plain words, and no em
 * dashes anywhere a reader sees.
 */

/* The figure order, which is where figure numbers come from. Keep it in step
   with the JSX below. */
const FIGURES = [
  'wheel', 'matrix', 'product', 'fraction', 'circuit', 'cost', 'doors',
  'peaks', 'approx', 'catalogue',
]

const RECORD = [
  { k: 'Assumes', v: <>Course 1, <LessonLink id="multi_qubit_system" /> and <LessonLink id="deutsch_jozsa" />: phase, interference, controlled gates, and a register of n qubits.</> },
  { k: 'Figures', v: '10, all live, six of them run on the sandbox engine' },
  { k: 'Practice', v: 'Three worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

/* The closing recap, one row per part: what the part claimed and what that
   claim rests on. Plain strings, because the recap is read as sentences. */
const RECAP = [
  { part: 1, claim: 'QFT|x⟩ gives every basis state |k⟩ the same magnitude, 1 over root N. All of x is in the phases.', basis: 'The defining formula: each term is 1 over root N times a phase factor, and a phase factor has magnitude 1.' },
  { part: 2, claim: 'The transform is the discrete Fourier matrix. It is unitary, and its inverse negates every phase.', basis: 'Stacking QFT|x⟩ for each x as columns gives the matrix entry by entry.' },
  { part: 3, claim: 'QFT|x⟩ is a product state: n separate wires, no entanglement.', basis: 'The sum over N terms factors into n single qubit states, and multiplying them out gives back every term.' },
  { part: 4, claim: 'Wire j turns by the binary fraction 0.x_(j-1)...x_0 of a full turn.', basis: 'Writing the phase x / 2^j in binary and dropping whole turns.' },
  { part: 5, claim: 'The circuit is one Hadamard per wire and one controlled rotation per pair of wires.', basis: 'A Hadamard writes a wire\'s first binary digit, and each controlled rotation adds one more.' },
  { part: 6, claim: 'The exact circuit costs about n squared over two gates, plus swaps a compiler can remove.', basis: 'Counting: n Hadamards and n(n-1)/2 rotations.' },
  { part: 7, claim: 'The QFT is not a faster FFT.', basis: 'Loading arbitrary data costs about 2^n gates, and reading the output amplitudes costs shots that grow with N.' },
  { part: 8, claim: 'A comb of period r becomes peaks at multiples of N / r, whatever its offset.', basis: 'The phases cancel at every other outcome, and a shift multiplies each output amplitude by a phase only.' },
  { part: 9, claim: 'Dropping the smallest rotations cuts the cost to about n log n and helps on hardware.', basis: 'Those rotations are smaller than a real gate\'s error, and they only change the least significant digits.' },
]

export default function QftChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('qft', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="qft"
        title="The Quantum Fourier Transform"
        lede="The same matrix a signal processing course writes down, applied to 2^n amplitudes by about n squared gates. That sounds like an exponentially fast FFT and it is not one, for reasons worth understanding, because what it is instead is the engine underneath Shor's algorithm."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say where the transform puts its answer, and why a measurement misses it.</li>
            <li>Show that the output is a product state, and use that to build the circuit.</li>
            <li>Read each wire as a binary fraction of the input.</li>
            <li>Explain precisely why this is not a faster FFT.</li>
            <li>Show what it is for: turning a period into a position.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-output') && (
      <Part
        id="part-output"
        index={1}
        eyebrow="The output"
        title="Equal heights, and all the answer in the phases"
        lede="Start with what comes out rather than with the circuit. One fact here rules out most of the wrong pictures of this algorithm."
      >
        <Split>
        <Prose>
          <p>
            The transform is defined by what it does to each basis state. A
            register of n qubits has N = 2^n basis states, and the basis state
            |x⟩ is the register holding the whole number x written in binary.
            On three qubits, |5⟩ is |101⟩. Give the transform |x⟩ and it
            returns
          </p>
          <MathText
            value="\mathrm{QFT}\,|x\rangle \;=\; \frac{1}{\sqrt N}\sum_{k=0}^{N-1} e^{2\pi i x k / N}\,|k\rangle"
            display
          />
          <p>
            Read the formula term by term. The output is a sum over every basis
            state |k⟩, from |0⟩ to |N − 1⟩. Each |k⟩ has amplitude 1 over root N
            times the phase factor e^(2 pi i x k / N).
          </p>
          <p>
            Look at the magnitudes first. A phase factor has magnitude 1, so
            every |k⟩ has the same magnitude, 1 over root N, whatever x was. The
            transform spread the register evenly over every basis state and
            gave each one a different phase.
          </p>
          <p>
            So a measurement in the computational basis returns a uniformly
            random number, and it returns a uniformly random number for every
            input. Nothing about x survives into the probabilities.
          </p>
          <p>
            The phases do carry x, and they carry it in a readable way. Step
            from |k⟩ to |k + 1⟩ and the phase advances by x / N of a full turn.
            Across all N basis states the phase winds around exactly x times.
          </p>
          <p>
            That is the transform: a number in, a rate of rotation out. Keep
            hold of the fact that the magnitudes never change, because part 07
            builds an argument on it.
          </p>
        </Prose>

        <Figure
          id="wheel"
          label="The output of the transform, as dials"
          caption="Each dial is one basis state's phase, read off the real circuit. Raise x and the arrows fan out, completing exactly x full turns across the register. The magnitude beside them does not move, at any input, ever."
        >
          <PhaseWheel />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          The transform of a basis state has equal magnitudes everywhere. All of
          the information is in the phases, which wind x times across the
          register, and a plain measurement sees none of it.
        </Takeaway>

        <Trap
          claim="Measuring after the transform tells you something about x."
          truth="It does not. Every outcome has probability 1 over N, for every input. Anything useful built on the QFT has to arrange for the phases to turn into probabilities before the measurement, which is what parts 07 and 08 are about."
        />
        </Row>

        <SelfCheck
          question="What is QFT|0⟩, and why is |0⟩ the only input that gives it?"
          answer="An equal superposition of every |k⟩ with every phase zero, which is what n plain Hadamards already produce. It is the only such input because the phase step from |k⟩ to |k + 1⟩ is x / N of a turn, so any other x fans the arrows out."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-fourier') && (
      <Part
        id="part-fourier"
        index={2}
        eyebrow="The name"
        title="Why this is a Fourier transform and not just called one"
        lede="Stack the outputs as columns and the matrix that appears is the discrete Fourier matrix, entry for entry."
      >
        <Split lean>
        <Prose>
          <p>
            A transform is defined by what it does to a basis, so writing down
            QFT|x⟩ for each x and stacking those as columns gives the whole
            matrix. Column x is QFT|x⟩. Its entry in row k is the amplitude
            of |k⟩ in that output:
          </p>
          <MathText value="M_{kx} \;=\; \frac{1}{\sqrt N}\, e^{2\pi i k x / N} \;=\; \frac{1}{\sqrt N}\,\omega^{kx}, \qquad \omega = e^{2\pi i / N}" display />
          <p>
            where omega is a primitive Nth root of unity, meaning a number that
            returns to 1 after exactly N multiplications. That matrix is the
            discrete Fourier transform. Not an analogue of it, not something
            with a similar flavour: it is the same matrix, with the same
            normalisation a signal processing course would use.
          </p>
          <p>
            It is also unitary, which is the requirement <LessonLink id="single_gates" /> imposed on
            every quantum gate. Its columns are orthogonal and each has length
            1, so it is a legal operation on a register and it can be undone.
          </p>
          <p>
            The inverse transform is the same matrix with the sign of every
            phase flipped. That matters more than it sounds: <LessonLink id="phase_estimation">phase estimation</LessonLink>,
            the next lesson, runs the transform backwards, and it needs no new
            construction to do it.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="Being the same matrix means it does the same job as an FFT."
            truth="It applies the same matrix to a different kind of object. An FFT is handed a list of N numbers and returns a list of N numbers. The QFT is applied to a register whose amplitudes nobody can write down and nobody can read back. Part 07 is that difference in full."
          />

          <Takeaway>
            The QFT is the discrete Fourier matrix, applied to the amplitudes of a
            register. It is unitary, so it is a legal gate, and its inverse is the
            same thing with the phases negated.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="matrix"
          label="The discrete Fourier matrix, as phases"
          wide
          caption="Every entry is a root of unity, drawn by its angle rather than its number. Row 0 is flat, row 1 makes one turn across the row, row k makes k. Select a cell to read its value. A column is the transform of one input, which is the fan of arrows from Fig. 1."
        >
          <DftMatrix />
        </Figure>

        <SelfCheck
          question="The matrix is N by N, and N is 2^n. How can a circuit of n squared gates apply an exponentially large matrix?"
          answer="Because the matrix has enormous structure, and the next part names it: the transform of a basis state factors into n independent single qubit states. A general N by N unitary would need about N squared gates. This one needs n squared because it barely mixes the wires at all."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-product') && (
      <Part
        id="part-product"
        index={3}
        eyebrow="The key identity"
        title="The output is not entangled"
        lede="A sum over 2^n terms, each with its own phase, that comes apart completely into n separate qubits. This is why a small circuit is possible at all."
      >
        <Split lean>
        <Prose>
          <p>
            The formula in part 01 is a sum over N terms and it looks like the
            most tangled object in the course. It is the opposite. It factors:
          </p>
          <MathText
            value="\mathrm{QFT}\,|x\rangle \;=\; \bigotimes_{j=1}^{n} \frac{1}{\sqrt 2}\Big(|0\rangle + e^{2\pi i x / 2^{\,j}}|1\rangle\Big)"
            display
          />
          <p>
            Every wire is in its own state. No wire is entangled with any other.
            Multiplying the n factors out reproduces the sum exactly, because
            picking |1⟩ from a factor multiplies in its phase and picking
            |0⟩ does not, so each of the N ways of choosing gives one term
            of the sum with the right total phase.
          </p>
          <p>
            This is the single most useful fact in the chapter. A general state
            of n qubits needs 2^n amplitudes to describe and cannot be built
            cheaply. A product state needs n descriptions, one per wire, and
            each wire can be set with a few gates acting on it alone.
          </p>
          <p>
            So the circuit does not have to arrange 2^n amplitudes. It has to
            put each of n wires into the right single qubit state. That is a
            job whose cost could plausibly be quadratic, and part 05 shows that
            it is.
          </p>
          <p>
            Notice also what the factors have in common. Wire j carries the
            phase for x over 2^j, so each wire turns exactly half as far as the
            one before it. That halving is the whole content of the next part.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="A superposition over 2^n terms must be entangled."
            truth="No. An equal superposition over every basis string is what n Hadamards on n separate wires produce, and nothing there is entangled either. Entanglement is about whether the state factors, not about how many terms are in the sum when you write it out in one basis."
          />

          <Takeaway>
            The transform of a basis state is a product state. It creates no
            entanglement whatever, which is exactly why n wires can be set
            independently and the circuit can be small.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="product"
          label="Every wire has a state of its own"
          wide
          caption="Each wire's own state is read off the simulator, and the length of its Bloch vector is printed. The entanglement lesson used that reading to detect entanglement; here it reads 1 on every wire, at every input, which means there is none. The strip underneath rebuilds each basis state's phase by adding up the wires."
        >
          <ProductForm />
        </Figure>

        <Worked
          title="Multiplying the factors out at n = 2"
          question="Take x = 1 and N = 4. Write the two factors and check their product gives the four amplitudes from part 01."
          steps={[
            'The factors are (|0⟩ + e^(pi i)|1⟩)/root 2 and (|0⟩ + e^(pi i / 2)|1⟩)/root 2, which is (|0⟩ - |1⟩)/root 2 and (|0⟩ + i|1⟩)/root 2.',
            'Multiplying gives four terms, each with coefficient one half: |00⟩ with phase 1, |01⟩ with phase i, |10⟩ with phase -1, |11⟩ with phase -i.',
            'The formula says the phase of |k⟩ is e^(2 pi i k / 4), which for k = 0, 1, 2, 3 is 1, i, -1, -i.',
          ]}
          answer="They agree term by term. Two independent wires produced four different phases, and no gate ever acted on both wires at once to do it."
        />

        <SelfCheck
          question="How many numbers do you need to describe the output of the transform on 20 qubits?"
          answer="Twenty, one phase per wire, because it is a product state. Written out in the computational basis it has about a million amplitudes, but they are all determined by those twenty numbers. That gap is the whole reason the circuit is cheap."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-fraction') && (
      <Part
        id="part-fraction"
        index={4}
        eyebrow="Reading a wire"
        title="Each wire holds the input, written to a different precision"
        lede="The phase on a wire is a binary fraction of x. Which digits it uses is decided by which wire it is, and that is the circuit in disguise."
      >
        <Split>
        <Prose>
          <p>
            Take the phase on wire j from the product form and write the
            fraction in binary. If x has bits x_(n-1) down to x_0, then
          </p>
          <MathText
            value="\frac{x}{2^{\,j}} \bmod 1 \;=\; 0.x_{j-1}x_{j-2}\ldots x_0"
            display
          />
          <p>
            which is a notation worth reading slowly. The digits after the point
            are the last few bits of x, and the wire turns by that fraction of a
            full circle. So 0.1 is a half turn, 0.01 is a quarter turn, and
            0.101 is five eighths of a turn.
          </p>
          <p>
            The coarsest wire sees only the last bit of x, so it can only point
            up or down. The next sees the last two bits, so quarter turns become
            available. The finest wire sees every bit and resolves one part in N.
          </p>
          <p>
            Read that as a description and it says the transform is a change of
            basis: nothing was computed, x was rewritten, coarse parts on some
            wires and fine detail on others.
          </p>
          <p>
            Read it as a construction and it says something much more useful.
            To build a wire you write its first digit, then add the second, then
            the third. Something that produces a first digit, and something that
            adds one more digit at a time, would be enough. Those two things are
            a Hadamard and a controlled rotation.
          </p>
        </Prose>

        <Figure
          id="fraction"
          label="One wire per row, one binary digit at a time"
          caption="Each row shows what one wire's phase is: a binary fraction of x, with a dial beside it. Raise x and watch which rows change. The bottom row uses every bit of x and the top row uses only the last one, which is why each wire turns half as far as the one below it."
        >
          <BinaryFraction />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          Wire j turns by the binary fraction 0.x_(j-1)...x_0 of a full circle.
          Every wire holds the same number to a different precision, and adding
          one digit is exactly one controlled rotation.
        </Takeaway>

        <Trap
          claim="The wires each hold a different part of x, so between them they store it once."
          truth="They overlap heavily. The finest wire already contains every bit of x on its own. What differs between wires is precision, not which part of the number they carry."
        />
        </Row>

        <SelfCheck
          question="On 3 qubits with x = 5, what fraction of a turn does each wire hold?"
          answer="Five in binary is 101. The coarsest wire uses the last bit, 0.1, which is half a turn. The next uses the last two, 0.01, which is a quarter. The finest uses all three, 0.101, which is five eighths. Each is half the one below, as the product form requires."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-circuit') && (
      <Part
        id="part-circuit"
        index={5}
        eyebrow="The circuit"
        title="One Hadamard per wire, one rotation per pair"
        lede="Now build what part 04 described. Each gate writes exactly one binary digit of one wire's phase."
      >
        <Split lean>
        <Prose>
          <p>
            Start with a Hadamard on a wire. It takes |0⟩ to (|0⟩ +
            |1⟩) over root 2 and |1⟩ to (|0⟩ -
            |1⟩) over root 2, so the phase it writes is a half turn when
            that wire's bit is 1 and nothing when it is 0. That is the first
            binary digit, 0.x, and it is precisely what the coarsest wire needs.
          </p>
          <p>
            The finer wires need more digits, and each extra digit is a smaller
            rotation controlled by a bit further down the number. That is a
            controlled phase gate. The chapter and the lab both name them R_k,
            where R_k turns by pi over 2^(k-1):
          </p>
          <MathText
            value="R_k \;=\; \begin{pmatrix} 1 & 0 \\ 0 & e^{2\pi i / 2^k} \end{pmatrix}, \qquad R_2 = \tfrac{\pi}{2},\; R_3 = \tfrac{\pi}{4},\; \ldots" display
          />
          <p>
            So the recipe is: Hadamard a wire to write its first digit, then
            apply one controlled rotation from each less significant wire to add
            each further digit. Move to the next wire and repeat. Every pair of
            wires contributes exactly one rotation.
          </p>
          <p>
            The controls are what makes this work with no entanglement left
            over. A controlled phase gate is symmetric between its two wires and
            applies a phase only to the |11⟩ corner, so it adds a
            conditional rotation to a wire that is already spread without ever
            correlating the two.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="The controlled rotations entangle the wires."
            truth="They do not, here. Every wire ends with a Bloch vector of length 1, which part 03's figure shows directly. A controlled phase gate can entangle in general, but on the states this circuit produces it only ever adds a phase that the product form was already asking for."
          />

          <Takeaway>
            Hadamard writes a wire's first binary digit. Each controlled rotation
            adds one more, taken from a less significant wire. That is the whole
            circuit, and it is why there is one rotation for every pair.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="circuit"
          label="Every gate, with the dials live"
          wide
          caption="Step through one gate at a time and watch a single dial. A Hadamard swings it to a half turn or leaves it flat, writing the first digit. Each controlled rotation after that nudges the same dial by half as much again, adding one more digit. The other dials sit still while a wire is being finished."
        >
          <QftCircuit />
        </Figure>

        <SelfCheck
          question="Why does the circuit process the most significant wire first?"
          answer="Because that wire needs the most digits, so it needs a rotation from every other wire. Working down from it means each wire is finished before the wires below it are disturbed. The order is bookkeeping rather than physics: the gates on different wires largely commute."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-cost') && (
      <Part
        id="part-cost"
        index={6}
        eyebrow="The cost"
        title="The swaps, and the number everyone quotes"
        lede="Count the gates, note what the swaps are for, and then be careful about the comparison the count invites."
      >
        <Split lean>
        <Prose>
          <p>
            Count them. One Hadamard per wire is n. One rotation per pair of
            wires is n(n-1)/2. So the transform costs about n squared over two
            gates, which is quadratic in the number of qubits.
          </p>
          <p>
            Then there are the swaps. The construction naturally produces the
            register in reverse bit order, because the wire that ends up holding
            the finest fraction is the one that started as the least significant
            bit. The swaps at the end put the register back into ordinary order.
          </p>
          <p>
            They change no phase and no probability. On real hardware they are
            usually not applied at all: the compiler relabels which physical
            qubit is called which, and the reversal costs nothing. They are in
            the diagram so that the output is in ordinary bit order as drawn.
            They change no amplitude.
          </p>
          <p>
            Now the comparison. The classical FFT on N points costs about N log
            N operations. The QFT costs about n squared gates, and N is 2^n, so
            n squared is about (log N) squared. Set those side by side and the
            QFT appears to be exponentially faster.
          </p>
          <p>
            This is the point at which nearly every account of the algorithm
            stops, and it is the point at which the reader acquires a false
            belief. The two numbers are prices for different jobs. Part 07 is
            about what the gate count leaves out.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="The final swaps could be dropped to save gates."
            truth="They are already free, so there is nothing to save. But they cannot simply be ignored either: without them the register is in reverse bit order, and anything reading it afterwards has to know that. Dropping them is a relabelling, not a deletion."
          />

          <Takeaway>
            About n squared over two gates, plus swaps that are free. That is a
            real fact about the circuit. What it is not is a like for like
            comparison against the FFT.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="cost"
          label="The gate count, and the comparison to be careful with"
          wide
          caption="Set the register size and read the count: n Hadamards, one rotation per pair, and swaps a compiler will remove. The table puts the QFT gate count next to the classical FFT operation count, and then says why those two columns are not a race."
        >
          <GateCount />
        </Figure>

        <Worked
          title="The count at n = 4"
          question="Four qubits. How many gates of each kind, and what is the total?"
          steps={[
            'One Hadamard per wire is 4.',
            'One rotation per pair of wires is 4 times 3 over 2, which is 6.',
            'Swaps pair the outer wires inward, so with 4 wires there are 2.',
          ]}
          answer="Twelve gates in total, and ten of them if the swaps are compiled away. The register it transforms has 16 amplitudes."
        />

        <SelfCheck
          question="At 20 qubits, how many gates, and how many amplitudes are being transformed?"
          answer="About 210 gates, and 2 to the 20 amplitudes, which is just over a million. That really is the transform being applied to a million amplitudes by two hundred gates, and it is the fact that makes the next part necessary rather than pedantic."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-notfft') && (
      <Part
        id="part-notfft"
        index={7}
        eyebrow="The correction"
        title="It is not a faster FFT, and here is exactly why"
        lede="The cheap transform sits between two expensive steps, and neither of them appears in the gate count."
      >
        <Split>
        <Prose>
          <p>
            An FFT is a service. You hand it N numbers and it hands you back N
            numbers. To use the QFT that way you would have to do the same two
            things, and both are barred.
          </p>
          <p>
            The first is getting the data in. Your N numbers have to become the
            amplitudes of a register. There is no cheap general way to do that:
            preparing an arbitrary state of n qubits takes on the order of 2^n
            gates, because there are 2^n amplitudes to set and each one needs
            specifying. Loading alone costs more than the classical transform.
          </p>
          <p>
            The second is getting the answer out, and it is the harder one. Part
            01 established that a measurement returns one index. It does not
            return an amplitude, and no measurement does. Recovering all N
            transformed amplitudes to a fixed precision needs a number of
            repetitions that grows with N, which is the same wall <LessonLink id="measurement" /> hit
            with tomography and it has the same answer.
          </p>
          <p>
            So the fast step is real, and it sits between two slow ones. The
            gate count in part 06 measures only the middle step. The loading
            step before it and the reading step after it each cost more than
            the classical FFT you were hoping to beat.
          </p>
          <p>
            This is not a limitation of current hardware and it is not waiting
            on a better loading technique. It is a statement about what a
            quantum state is: an object you can transform cheaply and cannot
            read.
          </p>
        </Prose>

        <Figure
          id="doors"
          label="Three steps, and two of them are shut"
          wide
          caption="Set a register size and a precision. The middle step is the gate count from Fig. 6 and it is genuinely small. The step before it and the step after it both grow with N, and neither appears in any quoted complexity for the QFT."
        >
          <NotAnFFT />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          You cannot load arbitrary data cheaply, and you cannot read the
          transformed amplitudes back. The QFT is fast only at the middle step,
          and the middle step was never the expensive one.
        </Takeaway>

        <Trap
          claim="Better state preparation hardware would open the first door."
          truth="Not in general. The cost is counting, not engineering: an arbitrary vector of 2^n amplitudes contains 2^n independent numbers, and specifying that many numbers takes that many instructions. Special vectors with structure can be loaded cheaply, and part 08 uses one."
        />
        </Row>

        <SelfCheck
          question="Given both doors are shut, why is the QFT worth building?"
          answer="Because a useful algorithm does not ask for the transformed vector. It arranges for the transform to concentrate the amplitude somewhere that a single measurement can find, and asks for that one number instead. Part 08 is the case that matters."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-periods') && (
      <Part
        id="part-periods"
        index={8}
        eyebrow="What it is for"
        title="Turning a period into a position"
        lede="One measurement is all you ever get. The transform arranges for one measurement to be enough."
      >
        <Split lean>
        <Prose>
          <p>
            Suppose the register holds an equal superposition of the basis
            states r apart, starting at some offset x0:
          </p>
          <MathText
            value="|\psi\rangle \;=\; \frac{1}{\sqrt M}\Big(|x_0\rangle + |x_0 + r\rangle + |x_0 + 2r\rangle + \cdots\Big)"
            display
          />
          <p>
            Here M is the number of terms that fit below N. The state is
            periodic with period r. Measuring it gives one of those basis states
            at random, which says nothing about the spacing between them.
          </p>
          <p>
            Now apply the transform. The output is not spread out. When r
            divides N, every |k⟩ that is not a multiple of N / r gets
            contributions whose phases cancel exactly. What is left is an equal
            superposition of |0⟩, |N / r⟩, |2N / r⟩ and so on. The peaks are
            sharp, and their spacing is N over r.
          </p>
          <p>
            So one measurement lands on a peak. Repeat a few times, look at the
            spacing, and divide N by it. The period, which was invisible in the
            probabilities before the transform, is now the only thing the
            probabilities are about.
          </p>
          <p>
            This avoids both of part 07's costs. The input is not arbitrary
            data. It is a state with structure that a short circuit can produce.
            And nobody asks for the output amplitudes: the answer is one number,
            and a handful of shots find it.
          </p>
          <p>
            There is one honest complication, and the figure has it. If r does
            not divide N exactly, the peaks are near multiples of N over r
            rather than exactly on them, and probability leaks into neighbouring
            outcomes. That is the usual case, and it is why a classical
            continued fraction step follows the measurement in Shor's algorithm.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="Shifting the periodic state changes the answer."
            truth="It changes every phase and no probability. The peaks stay exactly where they were, which is essential: in period finding the offset is unknown, and an answer that depended on it would be unusable."
          />

          <RealWorld title="Where this becomes Shor">
            <p>
              Shor's algorithm reduces factoring to finding the period of a
              function built from the number you want to factor. Evaluating that
              function into a register and measuring the output leaves the input
              register in exactly the periodic state above. The transform then
              turns that period into a measurable position, and a continued
              fraction step turns the measured position into r. Every part of that
              chain except the transform is classical.
            </p>
          </RealWorld>

          <Takeaway>
            The transform converts a period into a position. That is one number,
            it survives measurement, and it is the only property of the QFT any
            real algorithm uses.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="peaks"
          label="Periodic in, peaked out"
          wide
          caption="Set a period and compare before against after. Before the transform every index in the comb is equally likely and the spacing is invisible. After it, the probability sits on multiples of N over r. Drag the offset: shifting where the comb starts changes every phase and moves no peak."
        >
          <PeriodPeaks />
        </Figure>

        <Worked
          title="A comb of period 2 on three qubits"
          question="N = 8 and r = 2. Transform the comb (|0⟩ + |2⟩ + |4⟩ + |6⟩) / 2, then the shifted comb (|1⟩ + |3⟩ + |5⟩ + |7⟩) / 2."
          steps={[
            'The amplitude of |k⟩ in the output is one half times 1 over root 8, times the sum of e^(2 pi i j k / 8) over j = 0, 2, 4, 6.',
            'Write j = 2m. The sum becomes the sum of e^(2 pi i m k / 4) over m = 0 to 3. That is 4 when k is a multiple of 4, and 0 for every other k, because four equally spaced phases cancel.',
            'So only |0⟩ and |4⟩ survive, each with amplitude 4 / (2 root 8), which is 1 over root 2. The output is (|0⟩ + |4⟩) / root 2. The spacing is 4, which is N / r.',
            'Shifting the comb by one multiplies the term for |k⟩ by e^(2 pi i k / 8). At k = 0 that is 1. At k = 4 it is minus 1. The output is (|0⟩ − |4⟩) / root 2.',
          ]}
          answer="Both combs give outcome 0 or 4, each with probability one half. The shift changed a sign and moved no peak, and N divided by the spacing 4 gives back r = 2."
        />

        <SelfCheck
          question="N is 256 and the measured outcomes cluster at 0, 32, 64, 96 and so on. What is r?"
          answer="The spacing is 32, and r is N divided by the spacing, so r is 8. Note that you did not need to see every peak: two adjacent ones give the spacing, which is why a handful of shots is enough."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-approx') && (
      <Part
        id="part-approx"
        index={9}
        eyebrow="On hardware"
        title="Throwing away the rotations that are too small to apply"
        lede="Most of the gates in a large QFT turn by less than the machine's own error. Leaving them out makes the result better."
      >
        <Split lean>
        <Prose>
          <p>
            R_k turns by pi over 2^(k-1). By R_10 that is about a third of a
            degree, and by R_20 it is a millionth of a turn. A register large
            enough for Shor's algorithm asks for thousands of rotations of that
            size.
          </p>
          <p>
            No hardware can apply them. Every real gate carries an error, and
            once the intended rotation is smaller than that error the gate does
            more harm than good: you pay the error and receive nothing.
          </p>
          <p>
            So the approximate QFT drops every rotation finer than some cutoff.
            The count falls from about n squared over two to about n log n, and
            the fidelity loss can be kept below any fixed bound by choosing the
            cutoff to grow slowly with n.
          </p>
          <p>
            The reason it works is part 04. The dropped rotations write the
            least significant digits of a wire's phase, and those digits matter
            least to where the transform concentrates its amplitude. The coarse
            structure, which is what period finding reads, is carried by the
            rotations that are kept.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="An approximate algorithm gives an approximate answer."
            truth="Not here. Period finding reads which peak the measurement landed on, and a small phase error does not move a peak to a different integer. The approximation shifts probability slightly, and the answer that comes out is still exact."
          />

          <Takeaway>
            Drop rotations finer than the noise floor. The cost goes from n
            squared to about n log n, and on a real device the approximation is
            more accurate than the exact circuit.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="approx"
          label="What a cutoff costs"
          wide
          caption="Choose how fine a rotation to keep. The figure lists what was dropped, with the angle each one would have applied, and reports the worst fidelity over every possible input rather than at one convenient x. Cut too far and the verdict names the input where it broke."
        >
          <ApproximateQft />
        </Figure>

        <SelfCheck
          question="Why does the approximation get relatively cheaper as n grows?"
          answer="Because the cutoff does not have to grow as fast as n. Keeping rotations down to about log n of them per wire is enough for a fixed error, so the count is about n log n while the exact circuit is n squared. The larger the register, the greater the fraction of rotations that are too small to matter."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-traps') && (
      <Part
        id="part-traps"
        index={10}
        eyebrow="Recap"
        title="The chapter on one page"
        lede="Each claim the chapter made, with what it rests on and the part that shows it."
      >
        <Split>
        <Figure
          id="catalogue"
          label="Nine claims, and what each rests on"
          wide
          caption="One row per part. The first line is the claim. The second line is the reason it holds: a formula, a count or a cancellation you can check in that part's figure."
        >
          <FourierRecap rows={RECAP} />
        </Figure>

        <Rail>
          <Takeaway>
            The QFT applies the discrete Fourier matrix to 2^n amplitudes using
            about n squared gates, producing a product state whose wires hold the
            input as binary fractions. It cannot be used as a fast FFT, because
            loading and reading are both exponential. It is used to turn periodic
            structure into a position that a single measurement can find.
          </Takeaway>

          <SelfCheck
            question="One sentence: what does the QFT let you do that you could not do before?"
            answer="It lets a single measurement reveal the period of a state, by moving that period from the phases, where no measurement can see it, into the probabilities, where one can. Everything else about the transform is machinery for that."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The transform is in place. The next lesson, <LessonLink id="phase_estimation" />, is the machine that turns it into an answer, and this course closes with <LessonLink id="shors_algorithm" />, the algorithm both were built for.</>}
        settled={[
          'Say where the transform puts its answer, and why a plain measurement misses it.',
          'Show that the output is a product state, and derive the circuit from that.',
          'Read any wire as a binary fraction of the input.',
          'Give both reasons the QFT is not a faster FFT, with the costs.',
          'Explain how a period becomes a position, and why the offset does not matter. The lab\'s periodic input shows it.',
        ]}
        deferred={[
          {
            k: 'Phase estimation',
            v: <>The next lesson, <LessonLink id="phase_estimation" />, and the reason this one exists. It runs the transform backwards over a counting register to read the phase a gate multiplies one of its unchanged states by, which that lesson names an eigenvalue and defines. That is the form almost every application actually uses.</>,
          },
          {
            k: 'Shor\'s algorithm',
            v: <><LessonLink id="shors_algorithm" />, the last lesson of this course. Factoring reduces to period finding, and part 08 is the step that does the finding.</>,
          },
          {
            k: 'The hidden subgroup problem',
            v: 'The general pattern that Deutsch-Jozsa, Simon and Shor are all cases of. The Fourier transform over the right group is the tool in every one of them.',
          },
          {
            k: 'Loading data',
            v: 'The first shut door of part 07 is an active research area under the name QRAM. The results so far are about structured data, not arbitrary vectors.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
