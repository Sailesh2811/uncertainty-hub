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
import ElControlChain from './figures/ElControlChain.jsx'
import ElAdder from './figures/ElAdder.jsx'
import ElShift from './figures/ElShift.jsx'
import ElRlc from './figures/ElRlc.jsx'
import ElRc from './figures/ElRc.jsx'
import ElDiode from './figures/ElDiode.jsx'
import ElOpAmp from './figures/ElOpAmp.jsx'
import './chapters.css'

/**
 * Electronics for the Lab, the first lesson of QTM 06 Quantum Technology
 * Lab 1 (AICTE syllabus lines: "Digital electronics: adders, encoders,
 * flip-flops and shift registers" and "Analog electronics: RLC filters and
 * Q factor, diode circuits, op amps").
 *
 * Follows Boylestad and Nashelsky, Electronic Devices and Circuit Theory
 * (the chapters on diodes, op amps and digital circuits) and Horowitz and
 * Hill, The Art of Electronics, 3rd ed. (the chapters on foundations, diodes,
 * op amps and digital logic). This is a lab course: the chapter teaches the
 * bench, and the lab below runs it as three virtual benches with seeded
 * meter readings.
 *
 * Eight parts on four pages:
 *
 *  - 01 why a quantum lab needs electronics: the control and readout chain.
 *  - 02 logic gates, truth tables, half and full adders.
 *  - 03 encoders, decoders, latches, flip-flops and shift registers.
 *  - 04 the RLC circuit: resonance, Q and bandwidth.
 *  - 05 the RC filter and the Bode plot.
 *  - 06 diodes: the Shockley curve, a rectifier and its ripple.
 *  - 07 op amps: the golden rules, two amplifiers, gain-bandwidth, the TIA.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/lab/electronics.js; the chapter test pins the
 * worked examples against it.
 */

const FIGURES = ['chain', 'adder', 'shift', 'rlc', 'rc', 'diode', 'opamp']

const RECORD = [
  { k: 'Assumes', v: <>Complex numbers from <LessonLink id="complex_numbers" /> (for impedance) and the driven, damped oscillator from <LessonLink id="differential_equations" />.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'Three virtual benches and a knowledge check' },
]

const RECAP = [
  { claim: 'A quantum experiment is driven and read by electronics: a digital sequencer, converters, filters, a resonator and amplifiers.', rests: 'A 250 MHz FPGA clock ticks every 4 ns, so a 20 ns pulse is 5 ticks (Fig. 1).' },
  { claim: 'Gates are fixed truth tables. A half adder is an XOR and an AND; a full adder adds a carry in.', rests: '3 + 2 on a 2-bit ripple adder gives 101, which is 5, with 7 gates (Fig. 2).' },
  { claim: 'A flip-flop stores one bit and changes only on a clock edge. A chain of them is a shift register.', rests: 'Clocking 1, 0, 1, 1 into four D flip-flops leaves Q3 Q2 Q1 Q0 = 1 0 1 1 (Fig. 3).' },
  { claim: 'A series RLC resonates at f0 = 1/(2π√(LC)) with Q = (1/R)√(L/C) and bandwidth f0/Q.', rests: '10 µH, 1 nF and 10 Ω: 1.59 MHz, Q 10, 159 kHz (Fig. 4).' },
  { claim: 'An RC low-pass passes signals below fc = 1/(2πRC) and falls 20 dB per decade above it.', rests: '1 kΩ and 100 nF: 1.59 kHz, −3.01 dB and −45° at fc, −20.0 dB a decade above (Fig. 5).' },
  { claim: 'A diode conducts one way, its current growing tenfold for every 59.5 mV more forward voltage at 300 K.', rests: '1 mA at 0.655 V. A 10 V, 50 Hz rectifier on 1 kΩ and 1000 µF gives 9.3 V with 0.186 V of ripple (Fig. 6).' },
  { claim: 'With negative feedback an op amp gives gain set by resistors, and its bandwidth is the GBW over the noise gain.', rests: 'Gain −10 with a 10 MHz part: 909 kHz. A TIA turns 1 µA into 0.1 V on 100 kΩ (Fig. 7).' },
]

export default function ElectronicsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('electronics_for_quantum', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="electronics_for_quantum"
        title="Electronics for the Lab"
        lede="A qubit sits inside a refrigerator, but everything that controls it and reads it is ordinary electronics at room temperature. This lesson teaches the digital and analog circuits you will meet on a quantum lab bench, and the virtual benches at the end let you build and measure them."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Name the electronics between a computer and a qubit, and what each part does.</li>
            <li>Read a truth table and add two binary numbers with gates.</li>
            <li>Follow a flip-flop and a shift register clock by clock.</li>
            <li>Compute an RLC circuit&apos;s resonance, Q and bandwidth.</li>
            <li>Read a Bode plot and find an RC filter&apos;s corner.</li>
            <li>Use the diode equation, and size a rectifier&apos;s capacitor for its ripple.</li>
            <li>Design an op amp amplifier and predict its bandwidth.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-why') && (
      <Part
        id="part-why"
        index={1}
        eyebrow="Why electronics"
        title="Every qubit is driven and read by circuits"
        lede="A quantum computer is a small quantum device inside a large classical machine. The classical part is electronics."
      >
        <Split>
        <Prose>
          <p>
            A qubit is controlled by pulses: short bursts of microwave or
            laser light with a set length, frequency and phase. Something
            has to decide when each pulse starts, make its shape, and send
            it in. Something else has to catch the weak signal that comes
            back and turn it into a 0 or a 1.
          </p>
          <p>
            Both jobs are done by electronics at room temperature. Fig. 1
            shows the chain for a superconducting qubit. On the way in, an
            FPGA (a chip of programmable logic) sequences the pulses, a DAC
            (digital to analog converter) turns numbers into a voltage, and
            a mixer moves that voltage up to the qubit&apos;s frequency. On
            the way out, the qubit&apos;s state shifts a resonator, an
            amplifier makes the reply larger, and an ADC (analog to digital
            converter) turns it back into numbers.
          </p>
          <p>
            Timing is set by a clock: a square wave that ticks at a fixed
            rate. A 250 MHz clock ticks every 4 ns. Every circuit in this
            lesson appears somewhere in that chain. The{' '}
            <LessonLink id="cryogenics_and_control" /> and{' '}
            <LessonLink id="pulse_level_control" /> lessons follow it into
            the refrigerator.
          </p>
        </Prose>

        <Figure
          id="chain"
          label="The electronics around one qubit"
          caption="Top row: the control path, from the FPGA that sequences pulses to the qubit inside the refrigerator. Bottom row: the readout path back, from the resonator through an amplifier to the ADC. Choose a stage to see which part of this lesson teaches the circuit inside it."
        >
          <ElControlChain />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Counting clock ticks"
          question="An FPGA runs on a 250 MHz clock and a DAC samples at 1 GS/s (10⁹ samples a second). How many clock ticks long is a 20 ns pulse, and how many DAC samples describe it?"
          steps={[
            { do: 'One tick = 1/(250 × 10⁶) = 4 ns.', why: 'The period is one over the frequency.' },
            { do: '20 ns / 4 ns = 5 ticks.', why: 'Duration over period.' },
            { do: '20 ns × 10⁹ per second = 20 samples.', why: 'Duration times sample rate.' },
          ]}
          answer={<p>5 ticks and 20 samples. The FPGA decides when the pulse starts to the nearest 4 ns; the DAC draws its shape with 20 points.</p>}
        />

        <Rail>
          <Takeaway>
            Control is digital logic, converters and mixers. Readout is a
            resonator, amplifiers and an ADC. A clock sets the timing.
          </Takeaway>

          <Trap
            claim="Quantum hardware needs quantum electronics."
            truth="Almost all of it is classical. Only the qubit and, often, the first amplifier are quantum devices; the rest is the circuits in this lesson."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A pulse must start on a 2 ns grid. Is a 250 MHz clock fast enough on its own?"
          answer="No. It ticks every 4 ns. You need a 500 MHz clock, or a DAC that delays the pulse shape by fractions of a tick."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-logic') && (
      <Part
        id="part-logic"
        index={2}
        eyebrow="Logic gates"
        title="Truth tables, and adding with gates"
        lede="A digital circuit works with two voltage levels, read as 0 and 1. A gate turns its inputs into an output by a fixed rule."
      >
        <Split>
        <Prose>
          <p>
            A bit is a signal that is either low (0) or high (1). A logic
            gate takes one or two bits and gives one bit. Its truth table
            lists the output for every input. AND gives 1 only when both
            inputs are 1. OR gives 1 when either is. XOR (exclusive or)
            gives 1 when exactly one is. NOT flips its single input. NAND
            and NOR are AND and OR followed by NOT.
          </p>
          <p>
            Adding two bits gives a sum bit and a carry bit: 1 + 1 = 10 in
            binary, sum 0 and carry 1. The sum is XOR of the two bits; the
            carry is AND. Those two gates make a half adder.
          </p>
          <p>
            To add numbers with more bits, each column after the first must
            also add the carry from the column below. A full adder adds three
            bits: two half adders and an OR gate, five gates. A ripple adder
            chains them, bit 0 to the top, so the carry ripples upward:
          </p>
          <MathText value="s = a \oplus b \oplus c_{\text{in}}, \qquad c_{\text{out}} = ab + c_{\text{in}}(a \oplus b)" display />
          <p>
            Here ⊕ is XOR, a product is AND and a sum is OR. A 2-bit ripple
            adder is a half adder and a full adder: 2 + 5 = 7 gates.
          </p>
        </Prose>

        <Figure
          id="adder"
          label="A 2-bit ripple adder"
          caption="Bit 0 goes through a half adder, bit 1 through a full adder that also takes the carry c1 from bit 0. Choose A and B. The sum is read with the carry out as the top bit. 3 + 2 gives 101: bit 0 is 1 + 0 with no carry, bit 1 is 1 + 1, which is 0 carry 1."
        >
          <ElAdder />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="3 + 2 in binary"
          question="Add A = 11 (3) and B = 10 (2) on a 2-bit ripple adder. Give every sum and carry."
          steps={[
            { do: 'Bit 0: a0 = 1, b0 = 0. Sum 1 XOR 0 = 1, carry 1 AND 0 = 0.', why: 'The half adder.' },
            { do: 'Bit 1: a1 = 1, b1 = 1, carry in 0. Sum 1 ⊕ 1 ⊕ 0 = 0, carry out 1.', why: 'The full adder.' },
            { do: 'Read carry out, s1, s0: 1 0 1.', why: 'The carry out is the top bit.' },
          ]}
          answer={<p>101, which is 5. The answer needs three bits, so the carry out of a 2-bit adder is part of the result, not an error.</p>}
        />

        <Rail>
          <Takeaway>
            Half adder: sum = XOR, carry = AND. A full adder adds a carry in.
            An n-bit ripple adder is one half adder and n − 1 full adders.
          </Takeaway>

          <Trap
            claim="In binary 1 + 1 = 2."
            truth="There is no digit 2. 1 + 1 = 10: the column holds 0 and a 1 carries into the next column, as 5 + 5 carries in decimal."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A full adder gets a = 1, b = 1 and a carry in of 1. What are the sum and carry out?"
          answer="1 + 1 + 1 = 3 = 11 in binary: sum 1 and carry out 1."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-sequential') && (
      <Part
        id="part-sequential"
        index={3}
        eyebrow="Memory and timing"
        title="Encoders, flip-flops and shift registers"
        lede="Gates alone forget. A flip-flop remembers one bit, and a clock decides when it may change."
      >
        <Split>
        <Prose>
          <p>
            An encoder turns one active line among many into a binary code.
            A 4-to-2 priority encoder has inputs I0 to I3 and outputs the
            number of the highest one that is 1. A decoder does the reverse:
            a 2-bit code switches on one of four lines. Decoders pick which
            channel a pulse goes to; encoders report which detector fired.
          </p>
          <p>
            A circuit whose output depends on its past is sequential. The
            simplest memory is the SR latch, two NOR gates whose outputs feed
            each other. S (set) makes Q = 1, R (reset) makes Q = 0, and with
            both low it holds what it had. S = R = 1 is forbidden: both
            outputs go low and the state that follows is undefined.
          </p>
          <p>
            A D flip-flop copies its input D to its output Q only at a rising
            clock edge, the moment the clock goes from 0 to 1. Between edges
            Q holds still, whatever D does. Chain four of them, each one&apos;s
            Q feeding the next one&apos;s D, and you have a 4-bit shift
            register: on each edge every bit moves one place along and the
            input enters at the start.
          </p>
          <p>
            An FPGA is a large grid of such gates and flip-flops that you
            wire up in software. A pulse sequencer is a counter of flip-flops
            stepped by the clock, with logic that starts each pulse when the
            count reaches its time.
          </p>
        </Prose>

        <Figure
          id="shift"
          label="A shift register, edge by edge"
          caption="The input D is 1, 0, 1, 1, one bit per clock period. The dashed lines are the rising clock edges. Q0 copies D at each edge, Q1 copies the old Q0, and so on. Step through the edges: after four, the register reads Q3 Q2 Q1 Q0 = 1 0 1 1, the input in the order it arrived, first bit in Q3."
        >
          <ElShift />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="An encoder and a register"
          question="A priority encoder sees I3 I2 I1 I0 = 0 1 1 0. What does it output? Then clock 1, 0, 1, 1 into an empty 4-bit shift register: what does it hold after each edge?"
          steps={[
            { do: 'The highest active input is I2, so the code is 2 = 10, with valid = 1.', why: 'Priority: the highest wins, I1 is ignored.' },
            { do: 'After edge 1: 0001. After edge 2: 0010.', why: 'Written Q3 Q2 Q1 Q0; each edge shifts up and loads D into Q0.' },
            { do: 'After edge 3: 0101. After edge 4: 1011.', why: 'The same rule twice more.' },
          ]}
          answer={<p>The encoder gives 10. The register ends at 1011: the first bit sent has moved all the way to Q3.</p>}
        />

        <Rail>
          <Takeaway>
            A D flip-flop changes only on a clock edge. A shift register
            moves its bits one place per edge. Encoders and decoders convert
            between one active line and a binary code.
          </Takeaway>

          <Trap
            claim="An SR latch with S = 1 and R = 1 sets and resets at once, so it ends at 0."
            truth="Both outputs are forced low, which breaks the rule that Q̄ is the opposite of Q. When S and R drop together the latch can land either way. That input is not allowed."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="From 1011, you clock in two more 0s. What does the register hold?"
          answer="Each edge shifts up and loads 0: 0110, then 1100."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-rlc') && (
      <Part
        id="part-rlc"
        index={4}
        eyebrow="RLC circuits"
        title="Resonance, Q and bandwidth"
        lede="An inductor and a capacitor trade energy back and forth at one frequency. A resistor sets how sharply the circuit responds there."
      >
        <Split>
        <Prose>
          <p>
            A resistor R opposes current equally at every frequency. An
            inductor L opposes fast changes, and a capacitor C opposes slow
            ones. Impedance Z is the ratio of voltage to current for a sine
            wave, a complex number (see <LessonLink id="complex_numbers" />).
            At angular frequency ω = 2πf, a resistor gives R, an inductor iωL
            and a capacitor 1/(iωC). In series they add:
          </p>
          <MathText value="Z = R + i\left(\omega L - \frac{1}{\omega C}\right)" display />
          <p>
            At one frequency the inductor and the capacitor cancel and only R
            is left. That is the resonance:
          </p>
          <MathText value="f_0 = \frac{1}{2\pi\sqrt{LC}}" display />
          <p>
            Take the voltage across R as the output. It equals the drive at
            f0 and falls away on either side: the circuit is a band-pass
            filter. The quality factor Q measures how sharp the peak is. The
            bandwidth, the width between the two points where the output
            falls to 1/√2 of its peak, is f0/Q. For a series RLC,
          </p>
          <MathText value="Q = \frac{1}{R}\sqrt{\frac{L}{C}}" display />
          <p>
            This is the driven, damped oscillator of the{' '}
            <LessonLink id="differential_equations" /> lesson, with charge in
            place of position: L is the mass, 1/C the spring and R the
            damping.
          </p>
        </Prose>

        <Figure
          id="rlc"
          label="A series RLC as a band-pass filter"
          caption="The voltage across R divided by the drive, against frequency on a log scale, for L = 10 µH and C = 1 nF. The peak sits at f0 = 1.59 MHz whatever R is. The shaded band is the bandwidth, between the points where the curve crosses 1/√2. Choose R: 10 Ω gives Q = 10 and 159 kHz; 50 Ω gives Q = 2 and a broad hump."
        >
          <ElRlc />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="10 µH, 1 nF and 10 Ω"
          question="Find the resonant frequency, Q and bandwidth of a series RLC with L = 10 µH, C = 1 nF and R = 10 Ω, and the impedance at resonance."
          steps={[
            { do: '√(LC) = √(10⁻⁵ × 10⁻⁹) = 10⁻⁷ s.', why: 'Inside the resonance formula.' },
            { do: 'f0 = 1/(2π × 10⁻⁷) = 1.59 MHz.', why: 'f0 = 1/(2π√(LC)).' },
            { do: 'Q = (1/10) × √(10⁻⁵/10⁻⁹) = 100/10 = 10.', why: 'Q = (1/R)√(L/C).' },
            { do: 'Bandwidth = 1.59 MHz / 10 = 159 kHz. At f0, Z = R = 10 Ω.', why: 'f0/Q, and the reactances cancel.' },
          ]}
          answer={<p>1.59 MHz, Q = 10, 159 kHz. Doubling R to 20 Ω halves Q to 5 and doubles the bandwidth; f0 does not move.</p>}
        />

        <Rail>
          <Takeaway>
            f0 = 1/(2π√(LC)). Q = (1/R)√(L/C) for a series RLC. Bandwidth
            = f0/Q. R changes the width, not the centre.
          </Takeaway>

          <RealWorld title="The readout resonator">
            A superconducting qubit is read through a microwave resonator,
            an LC circuit on the chip near 7 GHz. With a loaded Q of 7,000
            its linewidth is 7 GHz / 7,000 = 1 MHz, which sets how fast a
            readout can be. The <LessonLink id="superconducting_chip" />{' '}
            lesson designs one.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="You need the same 1.59 MHz resonance but a bandwidth of 15.9 kHz. What R?"
          answer="Bandwidth f0/Q must fall ten times, so Q = 100 and R = √(L/C)/Q = 100/100 = 1 Ω."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-rc') && (
      <Part
        id="part-rc"
        index={5}
        eyebrow="Filters"
        title="The RC filter and the Bode plot"
        lede="A resistor and a capacitor make the simplest filter. A Bode plot shows what it does at every frequency at once."
      >
        <Split>
        <Prose>
          <p>
            Put a resistor in series and take the output across a capacitor.
            At low frequency the capacitor blocks current, so the output
            follows the input. At high frequency it is nearly a short, so
            the output falls. This is a first-order low-pass filter. Its
            corner frequency is
          </p>
          <MathText value="f_c = \frac{1}{2\pi RC}" display />
          <p>
            and its gain, output over input, at frequency f is
          </p>
          <MathText value="|H| = \frac{1}{\sqrt{1 + (f/f_c)^2}}" display />
          <p>
            Gain is usually given in decibels, 20 log<sub>10</sub>|H| for a
            voltage ratio. At fc the gain is 1/√2, which is −3.01 dB, and
            the output lags the input by 45°. Far above fc the gain falls by
            a factor of ten, −20 dB, for every tenfold rise in frequency.
          </p>
          <p>
            A Bode plot draws gain in dB and phase against frequency on a
            log axis. On it, the RC filter is a flat line that bends at fc
            into a straight slope of −20 dB per decade. Swap R and C and the
            same pair makes a high-pass filter. Filters like this clean the
            output of a DAC and remove the unwanted products of a mixer.
          </p>
        </Prose>

        <Figure
          id="rc"
          label="The Bode plot of an RC low-pass"
          caption="R = 1 kΩ and C = 100 nF, so fc = 1.59 kHz (dashed). Top: gain in dB, flat below fc and falling 20 dB per decade above. Bottom: phase, from 0° down to −90°, passing −45° at fc. Move the frequency: at fc read −3.0 dB and −45.0°; at 15.9 kHz read −20.0 dB and −84.3°."
        >
          <ElRc />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="1 kΩ and 100 nF"
          question="Find the corner of an RC low-pass with R = 1 kΩ and C = 100 nF, and its gain and phase at fc and at ten times fc."
          steps={[
            { do: 'fc = 1/(2π × 10³ × 10⁻⁷) = 1.59 kHz.', why: 'fc = 1/(2πRC).' },
            { do: 'At fc: |H| = 1/√2, so 20 log10(0.707) = −3.01 dB, phase −45°.', why: 'f/fc = 1.' },
            { do: 'At 15.9 kHz: |H| = 1/√101 = 0.0995, which is −20.0 dB.', why: 'f/fc = 10.' },
            { do: 'Phase = −atan(10) = −84.3°.', why: 'The phase is −atan(f/fc).' },
          ]}
          answer={<p>1.59 kHz. −3.01 dB and −45° at the corner; −20.0 dB and −84.3° a decade above.</p>}
        />

        <Rail>
          <Takeaway>
            fc = 1/(2πRC). At fc: −3 dB and −45°. Above it, −20 dB per decade.
          </Takeaway>

          <Trap
            claim="A filter's corner is where the signal is cut off."
            truth="At fc the signal still passes at 0.707 of its size. The filter rolls off gradually; a first-order filter is only 20 dB down a full decade past the corner."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="You need to pass 1 kHz but cut 100 kHz by at least 30 dB with one RC low-pass. Is fc = 2 kHz good enough?"
          answer="100 kHz is 50 times fc, so the gain is about 1/50, which is −34 dB: yes. At 1 kHz the gain is 1/√1.25 = 0.89, about −1 dB."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-diode') && (
      <Part
        id="part-diode"
        index={6}
        eyebrow="Diodes"
        title="One-way current, and turning AC into DC"
        lede="A diode lets current flow one way. Its current grows exponentially with voltage, which makes it a switch, a rectifier and a clamp."
      >
        <Split>
        <Prose>
          <p>
            A diode is a p-n junction. Forward biased (positive on the p
            side) it conducts; reverse biased it blocks, apart from a tiny
            leakage current I<sub>s</sub>. The Shockley equation gives the
            current at forward voltage V:
          </p>
          <MathText value="I = I_s\left(e^{V / n V_T} - 1\right), \qquad V_T = \frac{kT}{e}" display />
          <p>
            V<sub>T</sub> is the thermal voltage, 25.85 mV at 300 K, and n is
            close to 1 for a good silicon diode. Because the current is
            exponential, it rises tenfold for every n V<sub>T</sub> ln 10 =
            59.5 mV more voltage. A silicon diode with I<sub>s</sub> = 10⁻¹⁴ A
            carries 1 mA at 0.655 V. That is why a forward diode is often
            treated as a fixed drop of about 0.7 V.
          </p>
          <p>
            A half-wave rectifier passes only the positive half of an AC
            wave. Add a reservoir capacitor C across the load R: it charges
            to the peak minus the diode drop, then discharges through R
            until the next peak. The output sags by the ripple, about
          </p>
          <MathText value="\Delta V \approx \frac{I_{\text{load}}}{f\,C}" display />
          <p>
            A clamp is a diode that conducts only if a voltage tries to go
            past a limit, which protects a sensitive input from a spike.
          </p>
        </Prose>

        <Figure
          id="diode"
          label="The diode curve and a rectifier"
          caption="I-V curve: a silicon diode at 300 K with Is = 10⁻¹⁴ A. Almost no current flows below 0.5 V; then it rises steeply, reaching 1 mA at 0.655 V. Rectifier: a 10 V, 50 Hz input (dashed) through the diode into 1 kΩ and a reservoir capacitor. The output (solid) holds near 9.3 V and sags between peaks. Choose 100 µF: the ripple estimate grows ten times, to 1.86 V."
        >
          <ElDiode />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A diode and a rectifier"
          question="What forward voltage does the diode need for 1 mA, and how much more for 10 mA? Then a 10 V peak, 50 Hz half-wave rectifier with a 0.7 V drop feeds 1 kΩ with 1000 µF: find the output and the ripple."
          steps={[
            { do: 'V = VT ln(I/Is + 1) = 0.02585 × ln(10¹¹) = 0.655 V.', why: 'The Shockley equation solved for V.' },
            { do: '10 mA needs 59.5 mV more: 0.714 V.', why: 'One decade of current per VT ln 10.' },
            { do: 'Output = 10 − 0.7 = 9.3 V, so the load draws 9.3 mA.', why: 'The capacitor charges to peak minus drop.' },
            { do: 'Ripple ≈ 9.3 mA / (50 Hz × 1000 µF) = 0.186 V.', why: 'ΔV ≈ I/(fC).' },
          ]}
          answer={<p>0.655 V for 1 mA and 0.714 V for 10 mA. The rectifier gives 9.3 V with about 0.186 V of ripple; 100 µF would give ten times more.</p>}
        />

        <Rail>
          <Takeaway>
            I = Is(e<sup>V/nVT</sup> − 1): ten times the current for each
            59.5 mV at 300 K. Rectifier ripple ≈ I/(fC).
          </Takeaway>

          <Trap
            claim="A diode has a fixed 0.7 V drop."
            truth="The drop depends on the current: 0.655 V at 1 mA and 0.714 V at 10 mA for this diode. 0.7 V is a handy estimate, not a constant, and it falls by about 2 mV for each degree of warming."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="You want less than 0.05 V of ripple from the same rectifier and load. What capacitor?"
          answer="C ≥ I/(f ΔV) = 9.3 mA / (50 × 0.05) = 3,720 µF, so a 4,700 µF part."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-opamp') && (
      <Part
        id="part-opamp"
        index={7}
        eyebrow="Op amps"
        title="Amplifiers set by two resistors"
        lede="An op amp has an enormous gain. Feedback through two resistors trades most of it for a gain you choose, and the gain-bandwidth product sets how fast it can be."
      >
        <Split>
        <Prose>
          <p>
            An operational amplifier, or op amp, amplifies the difference
            between its two inputs by a very large factor. Used with negative
            feedback, an output fed back to the minus input, it obeys two
            golden rules: the output does whatever makes the two inputs equal,
            and no current flows into the inputs.
          </p>
          <p>
            In the inverting amplifier the signal enters through Rin and
            feedback runs through Rf. The minus input sits at 0 V, so the
            current Vin/Rin must all flow through Rf:
          </p>
          <MathText value="G_{\text{inv}} = -\frac{R_f}{R_{\text{in}}}, \qquad G_{\text{non-inv}} = 1 + \frac{R_f}{R_g}" display />
          <p>
            The non-inverting amplifier feeds the signal to the plus input,
            with Rf and Rg dividing the output back. Both have the noise
            gain 1 + Rf/Rin.
          </p>
          <p>
            A real op amp&apos;s own gain falls with frequency. The product
            of gain and bandwidth stays about constant, the GBW. The
            amplifier&apos;s bandwidth is
          </p>
          <MathText value="f_{-3\,\text{dB}} = \frac{\text{GBW}}{1 + R_f/R_{\text{in}}}" display />
          <p>
            A transimpedance amplifier (TIA) turns a current into a voltage:
            a photodiode drives the minus input and Rf alone sets
            V<sub>out</sub> = −I R<sub>f</sub>. It reads the photocurrents of
            the <LessonLink id="classical_sensing_and_noise" /> lesson.
          </p>
        </Prose>

        <Figure
          id="opamp"
          label="Gain against bandwidth"
          caption="Inverting amplifiers on an op amp with a 10 MHz gain-bandwidth product, Rin = 1 kΩ. The dashed line is the op amp's own gain, falling 20 dB per decade. Each solid curve is flat at Rf/Rin and bends down where it meets that line. Choose Rf: gain 10 (20 dB) reaches 909 kHz; gain 100 (40 dB) only 99.0 kHz; gain 1,000 only 9.99 kHz."
        >
          <ElOpAmp />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Gain, bandwidth and a TIA"
          question="An op amp has GBW = 10 MHz. Design an inverting gain of −10 with Rin = 1 kΩ and find its bandwidth. Then a TIA with Rf = 100 kΩ reads 1 µA of photocurrent: what is the output?"
          steps={[
            { do: 'Rf = 10 × 1 kΩ = 10 kΩ for a gain of −10.', why: 'G = −Rf/Rin.' },
            { do: 'Noise gain = 1 + 10 = 11, so f = 10 MHz / 11 = 909 kHz.', why: 'GBW over the noise gain.' },
            { do: 'TIA: Vout = −1 µA × 100 kΩ = −0.1 V.', why: 'Vout = −I Rf.' },
          ]}
          answer={<p>Rf = 10 kΩ, 909 kHz of bandwidth, and −0.1 V from the TIA. A non-inverting gain of 10 (Rf = 9 kΩ, Rg = 1 kΩ) has noise gain 10 and so 1 MHz.</p>}
        />

        <Rail>
          <Takeaway>
            Inverting: −Rf/Rin. Non-inverting: 1 + Rf/Rg. Bandwidth = GBW /
            (1 + Rf/Rin). A TIA gives −I Rf.
          </Takeaway>

          <Trap
            claim="An op amp can give a gain of 1,000 at 1 MHz if you choose the resistors."
            truth="Only if its GBW is at least about 1 GHz. A 10 MHz part at gain 1,000 is flat only to 10 kHz. For high gain at high frequency, split it across two stages."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With the same 10 MHz op amp, you need a gain of 100 up to 1 MHz. Can one stage do it? What about two stages of 10?"
          answer="One stage of 100 has only 99 kHz. Two stages of −10 each have 909 kHz, giving 100 overall with about 0.6 MHz of bandwidth: closer, but a faster op amp is the real fix."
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
            Logic and flip-flops time the experiment. RLC and RC circuits
            choose frequencies. Diodes rectify and protect. Op amps amplify,
            within their gain-bandwidth product.
          </Takeaway>

          <SelfCheck
            question="Which single change halves the bandwidth of a series RLC without moving f0: halve R, double L, or double C?"
            answer="Halve R. Q = (1/R)√(L/C) doubles, so f0/Q halves. Doubling L or C moves f0 itself."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has three virtual benches: build an adder and clock a shift register, sweep an RLC circuit and fit its resonance from noisy readings, and measure an op amp&apos;s gain against frequency. Next in the course is <LessonLink id="experiments_showing_quantum" />, the experiments that first showed light and matter are quantum.</>}
        settled={[
          'Trace the electronics from an FPGA to a qubit and back.',
          'Add binary numbers with gates.',
          'Follow a flip-flop and a shift register edge by edge.',
          'Compute resonance, Q and bandwidth.',
          'Read a Bode plot and design an RC filter.',
          'Use the diode equation and size a rectifier capacitor.',
          'Set an op amp gain and predict its bandwidth.',
        ]}
        deferred={[
          {
            k: 'Noise in the readout',
            v: <>Every resistor and amplifier adds noise. The <LessonLink id="statistics_and_noise" /> lesson measures it, and <LessonLink id="classical_sensing_and_noise" /> sets it against the signal from a photodiode.</>,
          },
          {
            k: 'Into the refrigerator',
            v: <>Attenuators, filters and cryogenic amplifiers between room temperature and the qubit are the subject of <LessonLink id="cryogenics_and_control" />.</>,
          },
          {
            k: 'Further reading',
            v: 'R. L. Boylestad and L. Nashelsky, Electronic Devices and Circuit Theory, the chapters on semiconductor diodes, diode applications, operational amplifiers and digital circuits. P. Horowitz and W. Hill, The Art of Electronics, 3rd ed., the chapters on foundations (RC and RLC circuits), diode circuits, ideal op amps, and digital logic and sequential circuits.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
