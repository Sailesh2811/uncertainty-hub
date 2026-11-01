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
import DeSlopeField from './figures/DeSlopeField.jsx'
import DeDecay from './figures/DeDecay.jsx'
import DeStepper from './figures/DeStepper.jsx'
import DeFreeOscillator from './figures/DeFreeOscillator.jsx'
import DeDamping from './figures/DeDamping.jsx'
import DeResonance from './figures/DeResonance.jsx'
import DeRabi from './figures/DeRabi.jsx'
import './chapters.css'

/**
 * Differential Equations, QTM 01 Mathematical Methods (AICTE syllabus line:
 * "ODEs and initial value problems: free, driven and damped oscillators").
 *
 * Follows Kreyszig, Advanced Engineering Mathematics, Sections 1.1 to 1.3,
 * 2.1 to 2.2, 2.4, 2.7 to 2.8 and 21.1, with the per-unit-mass convention
 * x'' + γx' + ω0²x = f cos ωt throughout.
 *
 * Eight parts on four pages:
 *
 *  - 01 what an ODE is, its order, an initial value problem.
 *  - 02 first-order decay, and a qubit's T1.
 *  - 03 stepping an ODE: Euler and RK4, and their errors.
 *  - 04 the free oscillator: two initial values fix amplitude and phase.
 *  - 05 damping: the characteristic equation, three regimes, Q.
 *  - 06 driving: steady state, resonance, phase lag, width γ.
 *  - 07 in quantum hardware: LC and readout resonators, Rabi driving.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/toolkit/differentialEquations.js; the chapter
 * test pins the worked examples against it.
 */

const FIGURES = ['slope', 'decay', 'stepper', 'free', 'damping', 'resonance', 'rabi']

const RECORD = [
  { k: 'Assumes', v: <>School calculus (a derivative as a slope), and the <LessonLink id="complex_numbers" /> lesson for Euler&apos;s formula in parts 04 and 05.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'An ODE relates an unknown function to its derivatives. Its order is the highest derivative. An initial value problem adds the starting values: one for first order, two for second order.', rests: 'Each initial value picks one curve from the family of solutions (Fig. 1).' },
  { claim: 'dx/dt = −x/τ has the solution x(0) exp(−t/τ). A qubit in |1⟩ is still there after a wait t with probability exp(−t/T1).', rests: 'Separation of variables. T1 = 100 µs gives 0.607 at 50 µs and a half time of 69.3 µs (Fig. 2).' },
  { claim: 'Euler\'s step has an error that halves when h halves. RK4\'s error falls sixteen times.', rests: 'Euler at h = 0.1 misses e⁻¹ by 0.019; RK4 by 3 × 10⁻⁷ (Fig. 3).' },
  { claim: 'x\'\' + ω0²x = 0 has the solution C cos(ω0t − φ). The two initial values fix C and φ.', rests: 'x(0) = 3, v(0) = 8, ω0 = 2 give C = 5 and φ = 53.1° (Fig. 4).' },
  { claim: 'Damping γ splits the motion into three regimes at γ = 2ω0. The quality factor Q = ω0/γ counts how long it rings.', rests: 'The roots of r² + γr + ω0² = 0. ω0 = 10 gives critical damping at γ = 20 (Fig. 5).' },
  { claim: 'A drive at ω gives a steady oscillation whose amplitude peaks at ω0, Q times the static value, with a 90° lag and a width of γ.', rests: 'A = f/√((ω0² − ω²)² + γ²ω²). ω0 = 10, γ = 1 give a peak 10 times the static amplitude (Fig. 6).' },
  { claim: 'Resonators, ring-down measurements and qubit driving are these same equations.', rests: 'A 7 GHz resonator with a 1 MHz linewidth has Q = 7,000. A 10 MHz Rabi drive flips a qubit in 50 ns (Fig. 7).' },
]

export default function DifferentialEquationsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('differential_equations', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="differential_equations"
        title="Differential Equations"
        lede="Physics rarely tells you where something is. It tells you how fast it changes. An equation that relates a quantity to its own rate of change is a differential equation, and the oscillator it describes is behind every resonator, every qubit drive and every decay you will measure."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say what an ODE, its order and an initial value problem are.</li>
            <li>Solve exponential decay and read a qubit&apos;s T1 from it.</li>
            <li>Step an ODE numerically and say how the error depends on the step.</li>
            <li>Find the amplitude and phase of a free oscillator from its starting values.</li>
            <li>Classify damping from the characteristic equation and compute Q.</li>
            <li>Compute the steady response of a driven oscillator, its resonance and its width.</li>
            <li>Recognise these equations in resonators and in driving a qubit.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-what-is-an-ode') && (
      <Part
        id="part-what-is-an-ode"
        index={1}
        eyebrow="What an ODE is"
        title="An equation for a rate of change"
        lede="A differential equation does not give the answer directly. It gives a rule for how the answer changes."
      >
        <Split>
        <Prose>
          <p>
            Let x(t) be a quantity that depends on time t: a position, a
            voltage, a probability. Its derivative dx/dt is its rate of
            change: how much x changes per unit time at that moment.
          </p>
          <p>
            An ordinary differential equation, or ODE, is an equation that
            relates an unknown function to its derivatives. &quot;Ordinary&quot;
            means there is one variable, here t. An equation with several
            variables, such as position and time, is a partial differential
            equation; the <LessonLink id="wave_equation" /> lesson is about
            one.
          </p>
          <p>
            The order of an ODE is the highest derivative in it. This one is
            first order:
          </p>
          <MathText value="\frac{dx}{dt} = -\frac{x}{\tau}" display />
          <p>
            It says: x always moves towards 0, and the rate is proportional
            to how far away it is. τ (tau) is a constant with units of time.
          </p>
          <p>
            A solution is a function that makes the equation true at every
            t. Here x(t) = c exp(−t/τ) works for any constant c, because its
            derivative is −1/τ times itself. One equation therefore has a
            whole family of solutions.
          </p>
          <p>
            To pick one member of the family, you give a starting value, such
            as x(0) = 1.5. An equation together with its starting values is
            an initial value problem. A first-order ODE needs one starting
            value. A second-order ODE, which contains d²x/dt², needs two:
            the starting position and the starting velocity.
          </p>
        </Prose>

        <Figure
          id="slope"
          label="A direction field and one solution"
          caption="Each dash has the slope dx/dt = −x/τ that the equation requires at its point: steep and downward high up, flat on the axis, steep and upward low down. The faint curves are solutions from other starting values. Drag x(0): the cyan curve is the one solution that starts there, and it follows the dashes."
        >
          <DeSlopeField />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Checking a solution"
          question="Show that x(t) = 5 exp(−2t) solves the initial value problem dx/dt = −2x, x(0) = 5. Then check that x(t) = exp(−t) solves x'' + 3x' + 2x = 0, and say its order."
          steps={[
            { do: 'dx/dt = 5 × (−2) exp(−2t) = −2 × 5 exp(−2t) = −2x.', why: 'The derivative of exp(kt) is k exp(kt).' },
            { do: 'x(0) = 5 exp(0) = 5.', why: 'The starting value matches.' },
            { do: 'For exp(−t): x\' = −exp(−t) and x\'\' = exp(−t).', why: 'Differentiate twice.' },
            { do: 'x\'\' + 3x\' + 2x = (1 − 3 + 2) exp(−t) = 0.', why: 'Substitute and collect.' },
          ]}
          answer={<p>Both are solutions. The second equation contains x&apos;&apos;, so it is second order, and an initial value problem for it would need both x(0) and x&apos;(0).</p>}
        />

        <Rail>
          <Takeaway>
            An ODE relates a function to its derivatives. Its order is the
            highest derivative. A first-order initial value problem needs one
            starting value; a second-order one needs two.
          </Takeaway>

          <Trap
            claim="An ODE has one solution."
            truth="It has a family of them. dx/dt = −x/τ is solved by c exp(−t/τ) for every c. The starting value is what picks one."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="How many starting values does the initial value problem for d²x/dt² = −9x need, and what are they usually?"
          answer="Two, because the equation is second order. Usually the starting position x(0) and the starting velocity x'(0)."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-decay') && (
      <Part
        id="part-decay"
        index={2}
        eyebrow="First order"
        title="Exponential decay, and how long a qubit stays excited"
        lede="The simplest ODE is also one of the most measured: a rate of loss proportional to what is left."
      >
        <Split>
        <Prose>
          <p>
            Solve dx/dt = −x/τ by separation of variables. Move every x to
            one side and every t to the other, then integrate both sides:
          </p>
          <MathText value="\int \frac{dx}{x} = -\int \frac{dt}{\tau} \;\;\Rightarrow\;\; \ln x = -\frac{t}{\tau} + c" display />
          <p>
            Exponentiate and use the starting value to fix the constant:
          </p>
          <MathText value="x(t) = x(0)\, e^{-t/\tau}" display />
          <p>
            τ is the time constant. After one τ, x has fallen to 1/e ≈ 0.368
            of its start. The half time, after which half is left, is
            τ ln 2 ≈ 0.693 τ.
          </p>
          <p>
            A qubit prepared in |1⟩ loses its energy to its surroundings and
            drops to |0⟩. To a good approximation the probability P1 of still
            finding it in |1⟩ obeys exactly this equation, with τ called T1,
            the energy relaxation time:
          </p>
          <MathText value="\frac{dP_1}{dt} = -\frac{P_1}{T_1}, \qquad P_1(t) = e^{-t/T_1}" display />
          <p>
            To measure T1, prepare |1⟩, wait t, measure, repeat for many t,
            and fit this exponential to the results.
          </p>
        </Prose>

        <Figure
          id="decay"
          label="Energy relaxation of a qubit"
          caption="The curve is P1(t) = exp(−t/T1), the chance a qubit prepared in |1⟩ is still in |1⟩ after waiting t. The dashed lines mark t = T1, where P1 = 0.368, and the half time T1 ln 2, where P1 = 0.5. Drag T1: the shape stays the same, only the time axis stretches. Drag the wait t to read P1."
        >
          <DeDecay />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A qubit with T1 = 100 µs"
          question="A qubit has T1 = 100 µs. What is the chance it is still in |1⟩ after 50 µs? When is the chance one half? What is left after 300 µs?"
          steps={[
            { do: 'P1(50 µs) = exp(−50/100) = exp(−0.5) = 0.607.', why: 'P1(t) = exp(−t/T1).' },
            { do: 'Half time = 100 × ln 2 = 69.3 µs.', why: 'Solve exp(−t/T1) = ½ for t.' },
            { do: 'P1(300 µs) = exp(−3) = 0.050.', why: 'Three time constants.' },
          ]}
          answer={<p>0.607 after 50 µs, one half after 69.3 µs, and only 5% after 300 µs. A computation on this qubit must finish in a small fraction of T1.</p>}
        />

        <Rail>
          <Takeaway>
            dx/dt = −x/τ gives x(0) exp(−t/τ). After τ, 0.368 is left; after
            τ ln 2, one half. A qubit&apos;s T1 is this τ.
          </Takeaway>

          <RealWorld title="T1 on today's devices">
            Superconducting qubits typically have T1 between tens and a few
            hundred microseconds. The{' '}
            <LessonLink id="noise_model" /> lesson turns T1 into an error per
            gate.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="After a wait of 2 T1, what fraction of qubits prepared in |1⟩ are still in |1⟩?"
          answer="exp(−2) ≈ 0.135, about 13.5%. Each T1 multiplies what is left by 0.368, so two give 0.368² ≈ 0.135."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-numerical') && (
      <Part
        id="part-numerical"
        index={3}
        eyebrow="Numerical steps"
        title="When there is no formula, take small steps"
        lede="Most ODEs met in practice have no closed-form solution. A computer solves them by stepping forward in time."
      >
        <Split>
        <Prose>
          <p>
            An ODE dx/dt = F(t, x) tells you the slope at the point where you
            are. Euler&apos;s method uses that slope to step forward a small
            time h:
          </p>
          <MathText value="x_{n+1} = x_n + h\,F(t_n, x_n)" display />
          <p>
            Each step follows the dash in the direction field for a time h.
            The true solution curves away during the step, so each step makes
            a small error, and the errors add up.
          </p>
          <p>
            For Euler&apos;s method the error at a fixed end time is
            proportional to h. Halve the step and the error halves. A method
            with this property is called first order.
          </p>
          <p>
            The classical Runge-Kutta method, RK4, samples the slope four
            times in each step (at the start, twice in the middle and at the
            end) and takes a weighted average. Its error is proportional to
            h⁴: halve the step and the error falls sixteen times. RK4 is the
            usual default for small problems.
          </p>
          <p>
            A second-order ODE is stepped by writing it as two first-order
            ones. For the oscillator in part 04, use the position x and the
            velocity v: dx/dt = v and dv/dt = −ω<sub>0</sub>²x. The lab steps
            the oscillator this way.
          </p>
        </Prose>

        <Figure
          id="stepper"
          label="Euler and RK4 on dx/dt = −x"
          caption="The line is the exact solution exp(−t), starting at 1. The dots are a numerical solution with step h. Choose h = 0.5 with Euler: two steps land at 0.25, well below the exact 0.368. Make h smaller and the dots move onto the line. Switch to RK4: even h = 0.5 lands within 0.0003."
        >
          <DeStepper />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Two Euler steps by hand"
          question="Use Euler's method with h = 0.5 to solve dx/dt = −x, x(0) = 1, up to t = 1. Compare with the exact value, then with h = 0.1 and h = 0.05."
          steps={[
            { do: 'Step 1: x1 = 1 + 0.5 × (−1) = 0.5.', why: 'The slope at x = 1 is −1.' },
            { do: 'Step 2: x2 = 0.5 + 0.5 × (−0.5) = 0.25.', why: 'The slope at x = 0.5 is −0.5.' },
            { do: 'The exact value is exp(−1) = 0.3679, so the error is 0.118.', why: 'Euler follows the starting slope too long.' },
            { do: 'h = 0.1 gives 0.9¹⁰ = 0.3487, error 0.0192. h = 0.05 gives error 0.0094.', why: 'Each Euler step multiplies x by 1 − h.' },
          ]}
          answer={<p>Halving h from 0.1 to 0.05 about halves the error, as a first-order method should. RK4 at h = 0.1 has an error of 3 × 10⁻⁷.</p>}
        />

        <Rail>
          <Takeaway>
            Euler: x + h × slope, error proportional to h. RK4: four slopes a
            step, error proportional to h⁴. A second-order ODE is stepped as
            two first-order ones.
          </Takeaway>

          <Trap
            claim="A small step makes Euler's method safe."
            truth="On an oscillator Euler adds a little energy every step, so the amplitude grows forever. With h = 0.1 and ω0 = 1 it grows by 64% in ten time units. The lab shows this."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="An Euler run has an error of 0.02. You want 0.005. What do you do to the step size?"
          answer="Divide it by 4. Euler's error is proportional to h, so a quarter of the step gives a quarter of the error, at four times the number of steps."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-free') && (
      <Part
        id="part-free"
        index={4}
        eyebrow="The free oscillator"
        title="Two starting values fix an oscillation"
        lede="A restoring force proportional to displacement gives the most important second-order ODE in physics."
      >
        <Split>
        <Prose>
          <p>
            A mass m on a spring of stiffness k feels a force −kx. Newton&apos;s
            law m x&apos;&apos; = −kx, divided by m, is the free harmonic
            oscillator:
          </p>
          <MathText value="\ddot{x} + \omega_0^2\, x = 0, \qquad \omega_0 = \sqrt{k/m}" display />
          <p>
            The dots mean time derivatives. ω<sub>0</sub> is the natural
            angular frequency, in radians per second. The period, the time
            for one full swing, is T = 2π/ω<sub>0</sub>.
          </p>
          <p>
            To solve it, try x = e<sup>rt</sup>. Substituting gives
            r² + ω<sub>0</sub>² = 0, so r = ±iω<sub>0</sub>. By Euler&apos;s
            formula from the <LessonLink id="complex_numbers" /> lesson,
            e<sup>±iω₀t</sup> = cos ω<sub>0</sub>t ± i sin ω<sub>0</sub>t, so
            the real solutions are combinations of cos and sin:
          </p>
          <MathText value="x(t) = A\cos\omega_0 t + B\sin\omega_0 t = C\cos(\omega_0 t - \varphi)" display />
          <p>
            The two initial values fix the two constants: A = x(0) and
            B = v(0)/ω<sub>0</sub>, where v is the velocity. The amplitude is
            C = √(A² + B²) and the phase φ is the angle whose cosine is A/C
            and sine is B/C.
          </p>
          <p>
            The energy per unit mass, ½v² + ½ω<sub>0</sub>²x², stays constant
            and equals ½ω<sub>0</sub>²C². Plotting x against v/ω<sub>0</sub>
            therefore draws a circle of radius C.
          </p>
        </Prose>

        <Figure
          id="free"
          label="A free oscillation and its circle"
          caption="Left: x(t) over two periods. Right: the same motion as the point (x, v/ω0), which goes round a circle of radius C. Drag x(0) and v(0): the starting point moves, the circle's radius is the amplitude C, and the angle of the cyan line is the phase φ. The period does not change, because it depends only on ω0 = 2 rad/s."
        >
          <DeFreeOscillator />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Amplitude and phase from the start"
          question="An oscillator with ω0 = 2 rad/s starts at x(0) = 3 with velocity v(0) = 8. Find its amplitude, phase, period and energy per unit mass."
          steps={[
            { do: 'A = x(0) = 3 and B = v(0)/ω0 = 8/2 = 4.', why: 'Set t = 0 in x and in its derivative.' },
            { do: 'C = √(3² + 4²) = 5.', why: 'The amplitude.' },
            { do: 'φ = arctan(4/3) = 53.1°.', why: 'A and B are both positive, so φ is in the first quadrant.' },
            { do: 'T = 2π/2 = 3.14 s. Energy = ½ × 2² × 5² = 50.', why: 'T = 2π/ω0 and E = ½ω0²C².' },
          ]}
          answer={<p>x(t) = 5 cos(2t − 53.1°). It swings between −5 and +5 every 3.14 s, whatever the starting values, because the period depends only on ω0.</p>}
        />

        <Rail>
          <Takeaway>
            x&apos;&apos; + ω0²x = 0 gives C cos(ω0t − φ). A = x(0),
            B = v(0)/ω0, C = √(A² + B²). The period 2π/ω0 does not depend on
            the amplitude.
          </Takeaway>

          <Trap
            claim="A larger swing takes longer."
            truth="Not for a harmonic oscillator. The period 2π/ω0 is the same for every amplitude. That is what makes it a good clock."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="An oscillator with ω0 = 2 starts at x(0) = 0 with v(0) = 8. What are A, B and the amplitude C?"
          answer="A = 0 and B = 8/2 = 4, so C = 4. The motion is x(t) = 4 sin 2t, with phase 90°."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-damped') && (
      <Part
        id="part-damped"
        index={5}
        eyebrow="Damping"
        title="Friction, three regimes, and the quality factor"
        lede="Add a force that opposes the velocity and the oscillation dies away. How it dies depends on one comparison."
      >
        <Split>
        <Prose>
          <p>
            Friction or electrical resistance adds a force proportional to
            the velocity and opposing it. Per unit mass, with damping rate γ
            (gamma):
          </p>
          <MathText value="\ddot{x} + \gamma\,\dot{x} + \omega_0^2\, x = 0" display />
          <p>
            Try x = e<sup>rt</sup> again. It works when r solves the
            characteristic equation, an ordinary quadratic:
          </p>
          <MathText value="r^2 + \gamma r + \omega_0^2 = 0, \qquad r = -\frac{\gamma}{2} \pm \sqrt{\frac{\gamma^2}{4} - \omega_0^2}" display />
          <p>
            The sign under the square root decides the motion:
          </p>
          <ul>
            <li>Underdamped, γ &lt; 2ω<sub>0</sub>: the roots are complex. The motion oscillates at ω<sub>d</sub> = √(ω<sub>0</sub>² − γ²/4) inside an envelope e<sup>−γt/2</sup>.</li>
            <li>Critically damped, γ = 2ω<sub>0</sub>: one repeated root. The motion returns to zero as fast as possible without crossing it.</li>
            <li>Overdamped, γ &gt; 2ω<sub>0</sub>: two negative real roots. The motion creeps back without oscillating.</li>
          </ul>
          <p>
            The energy of an underdamped oscillator falls about as
            e<sup>−γt</sup>. The quality factor Q = ω<sub>0</sub>/γ measures how
            many oscillations happen before the energy is gone: roughly Q/2π
            swings in each energy time constant 1/γ. A high Q means a long,
            clean ring.
          </p>
        </Prose>

        <Figure
          id="damping"
          label="Three regimes of damping"
          caption="ω0 = 10 rad/s, released from x = 1 at rest. Drag γ. Below 20 the motion rings inside the dashed envelope ±exp(−γt/2), and the roots are complex. At γ = 20 the two roots meet and the motion returns fastest without crossing zero. Above 20 the roots are real and the return is slower."
        >
          <DeDamping />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Roots and regimes for ω0 = 10"
          question="For x'' + γx' + 100x = 0, find the roots and Q for γ = 1, the critical γ, and the roots for γ = 25."
          steps={[
            { do: 'γ = 1: r = −0.5 ± √(0.25 − 100) = −0.5 ± 9.987i.', why: 'Negative under the root: underdamped.' },
            { do: 'Q = 10/1 = 10.', why: 'Q = ω0/γ.' },
            { do: 'Critical: γ = 2 × 10 = 20.', why: 'The square root vanishes.' },
            { do: 'γ = 25: r = −12.5 ± √(156.25 − 100) = −12.5 ± 7.5, so −5 and −20.', why: 'Positive under the root: overdamped.' },
          ]}
          answer={<p>γ = 1 rings at 9.987 rad/s with Q = 10. γ = 20 is critical. γ = 25 decays as a mix of exp(−5t) and exp(−20t), and the slow root, −5, sets how long it takes.</p>}
        />

        <Rail>
          <Takeaway>
            r² + γr + ω0² = 0. γ &lt; 2ω0 rings, γ = 2ω0 is critical,
            γ &gt; 2ω0 creeps. Q = ω0/γ; energy decays as exp(−γt).
          </Takeaway>

          <Trap
            claim="More damping always settles faster."
            truth="Only up to critical damping. Past γ = 2ω0 one root moves towards zero, so the return gets slower again. At γ = 25 the slow root is −5, against −10 at critical."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="An oscillator has ω0 = 10 rad/s and γ = 0.5. What is Q, and is it underdamped?"
          answer="Q = 10/0.5 = 20. It is underdamped, because 0.5 is less than 2ω0 = 20."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-driven') && (
      <Part
        id="part-driven"
        index={6}
        eyebrow="Driving and resonance"
        title="Push at the right frequency and the response is Q times larger"
        lede="An oscillating force keeps the motion going. After a while the oscillator moves at the drive's frequency, and how much it moves depends on how close that is to ω0."
      >
        <Split>
        <Prose>
          <p>
            Add a drive: a force f cos ωt per unit mass, with drive frequency
            ω. The equation is no longer zero on the right, so it is called
            nonhomogeneous:
          </p>
          <MathText value="\ddot{x} + \gamma\,\dot{x} + \omega_0^2\, x = f\cos\omega t" display />
          <p>
            Its general solution is the damped solution from part 05 plus one
            particular solution. The damped part dies away, so it is called
            the transient. What remains is the steady state, an oscillation at
            the drive frequency that lags the drive by an angle δ:
          </p>
          <MathText value="x_{\text{ss}}(t) = A\cos(\omega t - \delta), \qquad A = \frac{f}{\sqrt{(\omega_0^2 - \omega^2)^2 + \gamma^2\omega^2}}" display />
          <p>
            The lag satisfies tan δ = γω/(ω<sub>0</sub>² − ω²). Three cases
            show the shape:
          </p>
          <ul>
            <li>Slow drive, ω much less than ω<sub>0</sub>: A ≈ f/ω<sub>0</sub>², the static amplitude, and the response is in step with the drive.</li>
            <li>Drive at ω = ω<sub>0</sub>: A = f/(γω<sub>0</sub>), which is Q times the static amplitude. The lag is 90°.</li>
            <li>Fast drive, ω much more than ω<sub>0</sub>: A falls towards 0 and the response is almost 180° out of step.</li>
          </ul>
          <p>
            This peak near ω<sub>0</sub> is resonance. The power the drive
            feeds in peaks at exactly ω<sub>0</sub>, and falls to half at two
            frequencies exactly γ apart. That gap is the linewidth, so
            Q = ω<sub>0</sub>/γ is also the resonance frequency divided by
            its width.
          </p>
        </Prose>

        <Figure
          id="resonance"
          label="Resonance: amplitude and lag against drive frequency"
          caption="ω0 = 10 rad/s. Top: the steady amplitude A divided by the static amplitude, so it starts at 1 and peaks near ω0 at Q. The shaded band is the half-power width, γ wide. Bottom: the lag δ, rising from 0° through 90° at ω0 to nearly 180°. Lower γ: the peak grows taller and narrower and the lag switches more sharply."
        >
          <DeResonance />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A resonance with Q = 10"
          question="An oscillator has ω0 = 10 rad/s, γ = 1 and is driven with f = 1. Find the static amplitude, the amplitude and lag at ω = ω0, and the two half-power frequencies."
          steps={[
            { do: 'Static: A = 1/10² = 0.01.', why: 'ω → 0 leaves A = f/ω0².' },
            { do: 'At ω = 10: A = 1/(1 × 10) = 0.1, ten times the static amplitude.', why: 'A = f/(γω0), and Q = 10.' },
            { do: 'Lag: tan δ = 10/0, so δ = 90°.', why: 'ω0² − ω² = 0 at resonance.' },
            { do: 'Half power at ω = ±0.5 + √(0.25 + 100): 9.51 and 10.51 rad/s.', why: 'They solve (ω0² − ω²)² = γ²ω², and are γ = 1 apart.' },
          ]}
          answer={<p>The response at resonance is 0.1, Q = 10 times the static 0.01, a quarter cycle behind the drive. The resonance is 1 rad/s wide, centred on 10 rad/s.</p>}
        />

        <Rail>
          <Takeaway>
            Steady state: A = f/√((ω0² − ω²)² + γ²ω²). At ω0 it is Q times
            the static amplitude and lags by 90°. The width is γ.
          </Takeaway>

          <Trap
            claim="Right after the drive starts, the oscillator moves at the steady amplitude."
            truth="The transient is there too, and it dies only as exp(−γt/2). For γ = 1 that takes several seconds. The lab shows the beat between the two."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A resonance at ω0 = 10 rad/s has a half-power width of 0.5 rad/s. What is Q, and how many times the static amplitude is the response at resonance?"
          answer="The width is γ, so γ = 0.5 and Q = 10/0.5 = 20. The response at resonance is 20 times the static amplitude."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-quantum') && (
      <Part
        id="part-quantum"
        index={7}
        eyebrow="In quantum hardware"
        title="Resonators, ring-downs and driving a qubit"
        lede="The equations of this chapter are what engineers solve when they design a quantum processor."
      >
        <Split>
        <Prose>
          <p>
            An LC circuit is an inductor L joined to a capacitor C. The
            charge q on the capacitor obeys q&apos;&apos; + q/(LC) = 0, a free
            oscillator with ω<sub>0</sub> = 1/√(LC). Resistance adds
            damping. Superconducting chips use such circuits, called
            resonators, at a few gigahertz.
          </p>
          <p>
            A readout resonator is coupled to each qubit and is how the qubit
            is measured. Its linewidth is usually written κ (kappa) instead of
            γ. Engineers measure κ in two equivalent ways: by sweeping a
            drive across the resonance and reading the width, as in Fig. 6,
            or by switching the drive off and timing the decay of the stored
            energy as exp(−κt). The second is a ring-down measurement.
          </p>
          <p>
            A qubit is a two-level system, not a spring, but driving it is
            still an ODE problem. The Schrödinger equation for its two
            amplitudes is a pair of first-order linear ODEs. In a frame
            rotating with the drive, and after dropping terms that oscillate
            at twice the drive frequency, their coefficients are constant, so the
            characteristic-root method of part 05 solves them. For a qubit
            starting in |0⟩, driven with Rabi frequency Ω at a detuning Δ
            from its own frequency, the result is Rabi&apos;s formula:
          </p>
          <MathText value="P_1(t) = \frac{\Omega^2}{\Omega^2 + \Delta^2}\,\sin^2\!\left(\frac{\sqrt{\Omega^2 + \Delta^2}\;t}{2}\right)" display />
          <p>
            On resonance (Δ = 0) the qubit swings fully to |1⟩ at t = π/Ω,
            which is called a π pulse. Off resonance it swings faster but
            never fully. The largest value, Ω²/(Ω² + Δ²), traces a resonance
            curve of width 2Ω.
          </p>
        </Prose>

        <Figure
          id="rabi"
          label="Rabi oscillations of a driven qubit"
          caption="The qubit is driven with Ω/2π = 10 MHz. The curve is P1(t), the chance of finding it in |1⟩ after driving for t. On resonance it reaches 1 at 50 ns, the π pulse. Drag the detuning Δ: the oscillation speeds up and its top, the dashed line, drops to Ω²/(Ω² + Δ²), which is 0.5 at Δ = Ω."
        >
          <DeRabi />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A resonator and a π pulse"
          question="An LC resonator has L = 1 nH and C = 0.5 pF. A readout resonator at 7 GHz has κ/2π = 1 MHz. A qubit is driven with Ω/2π = 10 MHz. Find the LC frequency, the readout Q and energy lifetime, and the π pulse time."
          steps={[
            { do: 'ω0 = 1/√(10⁻⁹ × 0.5 × 10⁻¹²) = 4.47 × 10¹⁰ rad/s, so f0 = ω0/2π = 7.12 GHz.', why: 'ω0 = 1/√(LC).' },
            { do: 'Q = 7 GHz / 1 MHz = 7,000.', why: 'Q = frequency over linewidth; the 2π cancels.' },
            { do: 'Energy lifetime 1/κ = 1/(2π × 10⁶) = 159 ns.', why: 'The stored energy falls as exp(−κt).' },
            { do: 'π pulse: π/Ω = 1/(2 × 10 MHz) = 50 ns.', why: 'Ω = 2π × 10 MHz.' },
          ]}
          answer={<p>The LC circuit rings at 7.12 GHz. The readout resonator has Q = 7,000 and empties in about 159 ns. A 10 MHz drive flips the qubit in 50 ns.</p>}
        />

        <Rail>
          <Takeaway>
            LC: ω0 = 1/√(LC). A resonator&apos;s Q is its frequency over its
            linewidth κ. A driven qubit follows Rabi&apos;s formula; a π pulse
            lasts π/Ω.
          </Takeaway>

          <RealWorld title="Where these are calibrated">
            The <LessonLink id="pulse_level_control" /> lesson shapes the
            drive pulses whose length this formula sets, and the{' '}
            <LessonLink id="superconducting_chip" /> lesson designs the
            readout resonators.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A qubit is driven with Ω/2π = 5 MHz on resonance. How long is a π pulse? If the drive is detuned by Δ = Ω, what is the largest P1?"
          answer="π/Ω = 1/(2 × 5 MHz) = 100 ns. At Δ = Ω the largest P1 is Ω²/(2Ω²) = 0.5."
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
            Give an ODE its starting values and it has one solution. Decay is
            exponential, oscillators ring at ω0, damping sets Q = ω0/γ, and a
            drive at ω0 gives Q times the static response.
          </Takeaway>

          <SelfCheck
            question="An oscillator has ω0 = 10 rad/s and Q = 50. What is γ, and how wide is its resonance?"
            answer="γ = ω0/Q = 10/50 = 0.2 rad/s, and the half-power width is γ = 0.2 rad/s."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below sets up a damped, driven oscillator with any starting values, draws the exact solution beside an Euler or RK4 run, and traces the resonance curve. Next in the course is <LessonLink id="wave_equation" />, where the quantity depends on position as well as time.</>}
        settled={[
          'Recognise an ODE, its order and an initial value problem.',
          'Solve exponential decay and read T1.',
          'Step an ODE with Euler or RK4 and judge the error.',
          'Find a free oscillator\'s amplitude and phase from its start.',
          'Classify damping and compute Q, the resonance peak and its width.',
        ]}
        deferred={[
          {
            k: 'Waves',
            v: <>A string or a light field oscillates at every point at once. <LessonLink id="wave_equation" /> turns this chapter&apos;s oscillator into a partial differential equation.</>,
          },
          {
            k: 'Qubit decay in detail',
            v: <>The <LessonLink id="noise_model" /> lesson models T1 and dephasing as errors on gates.</>,
          },
          {
            k: 'Further reading',
            v: 'E. Kreyszig, Advanced Engineering Mathematics: Sections 1.1 to 1.3 (basic concepts, direction fields, separable ODEs), 2.1, 2.2 and 2.4 (second-order linear ODEs, free oscillations), 2.7 and 2.8 (forced oscillations, resonance) and 21.1 (Euler and Runge-Kutta). G. B. Arfken and H. J. Weber, Mathematical Methods for Physicists, the chapter on ordinary differential equations.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
