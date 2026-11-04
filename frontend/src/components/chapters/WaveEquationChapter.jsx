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
import WeSnapshots from './figures/WeSnapshots.jsx'
import WeStringElement from './figures/WeStringElement.jsx'
import WeDalembert from './figures/WeDalembert.jsx'
import WeModes from './figures/WeModes.jsx'
import WePluck from './figures/WePluck.jsx'
import WeEmWave from './figures/WeEmWave.jsx'
import WeResonator from './figures/WeResonator.jsx'
import './chapters.css'

/**
 * The Wave Equation, QTM 01 (Mathematical Methods for Quantum Technologies),
 * the syllabus line "PDEs and boundary value problems: the wave equation, EM
 * waves".
 *
 * The chapter follows Kreyszig, Advanced Engineering Mathematics (10th ed.),
 * Sections 12.2 to 12.4, and Arfken and Weber's PDE chapter. One worked string
 * (90 N, 1 g/m, 0.6 m, so 300 m/s and 250 Hz) runs through parts 02 to 05.
 *
 * Eight parts on four pages:
 *
 *  - 01 what a PDE is: a function of x and t, partial derivatives.
 *  - 02 the wave equation from Newton's law on a piece of string.
 *  - 03 travelling waves and d'Alembert's solution.
 *  - 04 boundary conditions, separation of variables, normal modes.
 *  - 05 any initial shape as a sum of modes: the Fourier sine series.
 *  - 06 light: Maxwell's equations in vacuum give the same equation.
 *  - 07 resonators, cavities and the particle in a box.
 *  - 08 the chapter on one page.
 *
 * Layout: each part is one Split. The prose, a do-and-notice paragraph for
 * the figure and the worked example sit on the left; the figure and the
 * part's cards ride in the rail beside them. Figs. 3 to 7 open on their own
 * worked example's numbers, so the reader can check each line against the
 * readout while it stays in view.
 *
 * Every number comes from lib/toolkit/waveEquation.js; the chapter test pins
 * the worked examples against it.
 */

const FIGURES = ['snapshots', 'element', 'dalembert', 'modes', 'pluck', 'emwave', 'resonator']

const RECORD = [
  { k: 'Assumes', v: <>The <LessonLink id="differential_equations" /> lesson: the oscillator equation and its sine and cosine solutions. Derivatives at school level.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A partial differential equation (PDE) relates the rates of change of a function of several variables, here position x and time t.', rests: 'A partial derivative changes one variable and holds the others fixed: slope at fixed t, velocity at fixed x (Fig. 1).' },
  { claim: 'A stretched string obeys ∂²u/∂t² = c² ∂²u/∂x², with c = √(T/μ).', rests: 'Newton\'s law on a short piece: the net pull is T times the change of slope. 90 N on 1 g/m gives 300 m/s (Fig. 2).' },
  { claim: 'Any shape f(x − ct) travels right at speed c, and f(x + ct) travels left. A shape released from rest splits into two halves.', rests: 'd\'Alembert: u = [f(x − ct) + f(x + ct)]/2. A bump at 0.30 m is at 0.15 m and 0.45 m after 0.5 ms (Fig. 3).' },
  { claim: 'Fixed ends allow only the normal modes sin(nπx/L), at f = nc/2L.', rests: 'Separating u = X(x)G(t) gives the oscillator equation twice; X(0) = X(L) = 0 picks k = nπ/L. 250, 500, 750 Hz (Fig. 4).' },
  { claim: 'Any initial shape is a sum of modes, with Fourier sine coefficients. A mode with a node at the pluck point is absent.', rests: 'A middle pluck has b1 = 0.811h, b2 = 0, b3 = −0.090h, and 81.1% of its energy in mode 1 (Fig. 5).' },
  { claim: 'Maxwell\'s equations in vacuum give the same wave equation for E and B, with speed 1/√(μ0ε0) = c.', rests: 'The waves are transverse, E ⟂ B, E0 = cB0. 100 V/m goes with 0.334 µT and 13.3 W/m² (Fig. 6).' },
  { claim: 'Resonators, optical cavities and the particle in a box are the same boundary value problem.', rests: 'A 10 mm line on silicon rings at 5.95 GHz; a 1 cm cavity has modes 14.99 GHz apart (Fig. 7).' },
]

export default function WaveEquationChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('wave_equation', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="wave_equation"
        title="The Wave Equation"
        lede="A vibrating string, a microwave on a chip and a beam of light obey one equation. This lesson builds it from Newton's law, solves it two ways, and shows how fixed ends turn a continuous string into a list of allowed frequencies. The same mathematics sets the frequency of a superconducting qubit's readout resonator."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say what a partial differential equation is and how it differs from an ordinary one.</li>
            <li>Derive the wave equation for a string and compute its wave speed.</li>
            <li>Use d&apos;Alembert&apos;s solution to follow a pulse along a string.</li>
            <li>Separate variables to find the normal modes and their frequencies.</li>
            <li>Write a plucked string as a sum of modes and read off which modes are missing.</li>
            <li>Relate the electric and magnetic fields of a light wave and compute its intensity.</li>
            <li>Find the frequency of a transmission line resonator from its length.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-pde') && (
      <Part
        id="part-pde"
        index={1}
        eyebrow="Partial derivatives"
        title="A quantity that depends on place and time"
        lede="An ordinary differential equation follows one number in time. What kind of equation follows a quantity that has a value at every point along a string at once? A partial one, and this part says what that means."
      >
        <Split>
        <div>
        <Prose>
          <p>
            In the <LessonLink id="differential_equations" /> lesson the
            unknown was one number that changes in time, such as the position
            x(t) of a mass on a spring. The equation that governs it is an
            ordinary differential equation (ODE): it has derivatives with
            respect to one variable only.
          </p>
          <p>
            A string is different. Every point along it moves. Call the
            sideways displacement of the string u. It depends on two
            variables: the position x along the string and the time t. We
            write u(x, t).
          </p>
          <p>
            A partial derivative changes one variable and holds the others
            fixed. ∂u/∂x is the slope of the string at one instant: freeze t
            and move along x. ∂u/∂t is the velocity of one point: freeze x and
            let t run. The symbol ∂ is a curly d, used to say that the other
            variables are held fixed.
          </p>
          <p>
            Fig. 1 opens at t = 0.5 ms and x = 0.15 m, where u reads 0.50 cm,
            the slope 2.62 cm/m and the velocity −7.85 m/s. Before you move x
            to 0.30 m, the middle of the string, guess what the slope reads
            there. It reads 0.00: the string is flat at its highest point,
            while the velocity grows to −11.11 m/s. Now move t to 1.0 ms with
            x still at 0.30 m. The displacement is 0.00 and the middle moves
            fastest, at −15.71 m/s. One function, two very different
            questions: how steep is it here, and how fast is this point going.
          </p>
          <p>
            A partial differential equation (PDE) is an equation between
            partial derivatives. The one this lesson is about is the wave
            equation:
          </p>
          <MathText value="\frac{\partial^2 u}{\partial t^2} \;=\; c^2\,\frac{\partial^2 u}{\partial x^2}" display />
          <p>
            Read it as a sentence. The acceleration of each point (left) is
            proportional to how curved the string is there (right). The
            constant c has units of speed, and part 03 shows it is the speed
            at which shapes travel. The Schrödinger equation of quantum
            mechanics is a PDE too, so a wavefunction spread over space obeys
            an equation of this kind.
          </p>
        </Prose>

        <Worked
          title="Checking a solution"
          question="Does u(x, t) = sin(x − 2t) solve the wave equation, and with what c?"
          steps={[
            { do: '∂u/∂x = cos(x − 2t), so ∂²u/∂x² = −sin(x − 2t).', why: 'Differentiate in x with t held fixed.' },
            { do: '∂u/∂t = −2 cos(x − 2t), so ∂²u/∂t² = −4 sin(x − 2t).', why: 'Differentiate in t with x held fixed; the chain rule gives the factor −2 each time.' },
            { do: '−4 sin(x − 2t) = c² × (−sin(x − 2t)) holds when c² = 4.', why: 'Put both sides into the equation.' },
          ]}
          answer={<p>Yes, with c = 2. Part 03 explains why: any function of x − 2t is a shape moving right at speed 2.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="snapshots"
            label="One function, two variables"
            caption="The string vibrating in its simplest pattern on a 0.6 m string, 1 cm at most. The t slider picks the instant, the x slider picks a point. The grey tangent line is the slope ∂u/∂x at that point; the readout also gives the velocity ∂u/∂t there. At t = 0.5 ms and x = 0.15 m the displacement is 0.50 cm, the slope 2.62 cm per metre, and the point moves down at 7.85 m/s."
          >
            <WeSnapshots />
          </Figure>

          <Takeaway>
            u(x, t) has a value at every place and time. ∂u/∂x is the slope
            at fixed t, ∂u/∂t the velocity at fixed x. The wave equation says
            acceleration = c² × curvature.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Does u(x, t) = sin(x) cos(3t) solve the wave equation with c = 3?"
          answer="Yes. ∂²u/∂t² = −9 sin(x) cos(3t) and ∂²u/∂x² = −sin(x) cos(3t), so the left side is 9 times the right side, and c² = 9."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-string') && (
      <Part
        id="part-string"
        index={2}
        eyebrow="Deriving it"
        title="Newton's law on a piece of string"
        lede="Where does the wave equation come from? It is not assumed. It follows from force equals mass times acceleration, applied to a short piece of a stretched string."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Take a string stretched with tension T, a force in newtons. Its
            mass per unit length is μ, in kilograms per metre. Assume the
            displacement is small, so the slope ∂u/∂x is much less than 1.
            That is the standard assumption for a vibrating string
            (Kreyszig, Section 12.2).
          </p>
          <p>
            Look at the two arrows marked T in Fig. 2. They are equally long,
            because the tension is the same all along the string, but the
            piece is curved, so they point at different angles. Before you
            read on, decide which way the piece is pushed. Both arrows tilt
            downward, so their up and down parts add instead of cancelling:
            the piece accelerates down, toward the inside of its curve.
          </p>
          <p>
            Now in symbols. The piece between x and x + Δx has mass μΔx.
            When the slope is small, the sideways part of the pull at each
            end is T times the slope there. At the right end it is
            T ∂u/∂x at x + Δx, upward if the slope is positive. At the left
            end the pull points the other way, so it contributes minus
            T ∂u/∂x at x.
          </p>
          <p>
            If the two slopes were equal the pulls would cancel. They differ
            when the string is curved. Newton&apos;s law for the sideways
            motion is:
          </p>
          <MathText value="\mu\,\Delta x\,\frac{\partial^2 u}{\partial t^2} \;=\; T\left[\frac{\partial u}{\partial x}(x + \Delta x) - \frac{\partial u}{\partial x}(x)\right]" display />
          <p>
            Divide by μΔx and let Δx shrink to zero. The bracket divided by Δx
            becomes the second derivative ∂²u/∂x². What is left is the wave
            equation, with
          </p>
          <MathText value="c \;=\; \sqrt{T/\mu}" display />
          <p>
            A tighter string (larger T) carries waves faster. A heavier string
            (larger μ) carries them slower. The worked string below, 300 m/s
            on 0.6 m, is the one every figure from here to part 05 uses.
          </p>
        </Prose>

        <Worked
          title="The chapter's string"
          question="A string has tension 90 N and mass 1 g per metre. Find the wave speed. What happens to it if the tension is made four times larger?"
          steps={[
            { do: 'μ = 1 g/m = 0.001 kg/m.', why: 'SI units.' },
            { do: 'c = √(90 / 0.001) = √90,000 = 300 m/s.', why: 'c = √(T/μ).' },
            { do: 'Four times the tension: c = √(360 / 0.001) = 600 m/s.', why: 'c grows as the square root of T.' },
          ]}
          answer={<p>300 m/s, and 600 m/s with four times the tension. This 300 m/s string, 0.6 m long, is used in the rest of the chapter.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="element"
            label="Forces on a short piece of string"
            caption="A short piece of a curved string, from x to x + Δx. The tension T pulls along the string at each end. Because the string is curved, the two ends point in different directions, so their up and down parts do not cancel. The leftover force, T times the change in slope, accelerates the piece's mass μΔx toward the inside of the curve."
          >
            <WeStringElement />
          </Figure>

          <Takeaway>
            Newton&apos;s law on a piece of string gives ∂²u/∂t² = c² ∂²u/∂x²
            with c = √(T/μ). The 90 N, 1 g/m string has c = 300 m/s.
          </Takeaway>

          <Trap
            claim="c is how fast the string itself moves."
            truth="c is how fast a shape travels along the string. Each point only moves sideways, at the velocity ∂u/∂t. In Fig. 1 a point moves at 7.85 m/s while shapes travel at 300 m/s."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The same 90 N tension is put on a string four times as heavy per metre. What is c?"
          answer="c = √(90 / 0.004) = √22,500 = 150 m/s. Four times the mass per length halves the speed."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-travelling') && (
      <Part
        id="part-travelling"
        index={3}
        eyebrow="Travelling waves"
        title="Shapes that move without changing"
        lede="What does a solution of the wave equation actually look like? The first way to answer: every solution is two shapes, one moving each way."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Take any function f of one variable and form f(x − ct). At time t
            it has the same shape as f(x), moved a distance ct to the right.
            Differentiating twice in t gives c² f″, and twice in x gives f″,
            so f(x − ct) solves the wave equation for every f. The same holds
            for f(x + ct), which moves left.
          </p>
          <p>
            d&apos;Alembert showed in 1747 that every solution on a long
            string is a sum of one right-moving and one left-moving shape
            (Kreyszig, Section 12.4). If the string is held in a shape f and
            released from rest, the solution is:
          </p>
          <MathText value="u(x, t) \;=\; \tfrac{1}{2}\big[f(x - ct) + f(x + ct)\big]" display />
          <p>
            At t = 0 the two halves add back to f. After that they separate:
            half the shape goes each way.
          </p>
          <p>
            Fig. 3 opens at t = 0.5 ms, the case worked below: each half has
            moved 0.15 m, the halves sit at 0.15 m and 0.45 m, and the middle
            of the string reads 0.00 cm. Slide t back to 0.0 to see the
            single bump, then forward again and watch the dashed halves part.
            Before you take t to 2.0 ms, predict the middle reading. It reads
            −1.00 cm: the halves have been to the ends, come back upside down,
            and met again.
          </p>
          <p>
            That turning over is what a fixed end does. A fixed end is where u
            must stay 0. Mathematically, it acts like a mirror image of the
            string, turned over, so the incoming pulse and its image always
            cancel at the end point.
          </p>
          <p>
            A sinusoid is the most common travelling shape: u = A sin(kx − ωt).
            Here k = 2π/λ is the wavenumber, λ the wavelength and ω = 2πf the
            angular frequency. It equals A sin(k(x − ct)) when ω = ck, which
            is the familiar rule c = fλ. On the 300 m/s string, a wavelength
            of 0.4 m goes with a frequency of 750 Hz.
          </p>
        </Prose>

        <Worked
          title="Where the halves are"
          question="On the 300 m/s string, a bump 1 cm high at x = 0.30 m is released from rest. Where are its two halves after 0.5 ms, and how high is each?"
          steps={[
            { do: 'Each half moves ct = 300 × 0.0005 = 0.15 m.', why: 'Both halves travel at c.' },
            { do: 'The right half is at 0.30 + 0.15 = 0.45 m; the left half at 0.30 − 0.15 = 0.15 m.', why: 'f(x − ct) moves right, f(x + ct) left.' },
            { do: 'Each half is 0.5 cm high.', why: 'The factor ½ in d\'Alembert\'s solution.' },
          ]}
          answer={<p>At 0.15 m and 0.45 m, each 0.5 cm high. The middle of the string, where the bump started, is back at 0.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="dalembert"
            label="A released bump splits in two"
            caption="A bump 1 cm high is held at x = 0.30 m on the 300 m/s string and released at t = 0. The dashed curves are the two halves, each 0.5 cm high, one moving right and one moving left; the solid curve is their sum. Move the t slider: at 0.5 ms the halves are at 0.15 m and 0.45 m. At 1 ms they reach the fixed ends, and they come back upside down. At 2 ms they meet in the middle as one inverted bump."
          >
            <WeDalembert />
          </Figure>

          <Takeaway>
            f(x − ct) moves right at c, f(x + ct) moves left. Released from
            rest, u = ½[f(x − ct) + f(x + ct)]. A pulse reflects from a fixed
            end upside down.
          </Takeaway>

          <Trap
            claim="Two pulses meeting on a string bounce off each other."
            truth="They pass through each other. The wave equation is linear, so the displacement is the sum of the two shapes at every moment, and each shape keeps moving as if the other were not there. The same linearity is what lets quantum states be added in superposition."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="In Fig. 3, when do the two halves first reach the ends of the 0.6 m string?"
          answer="Each half has 0.30 m to travel at 300 m/s, which takes 0.30 / 300 = 0.001 s = 1 ms."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-modes') && (
      <Part
        id="part-modes"
        index={4}
        eyebrow="Boundary value problems"
        title="Fixed ends allow only certain frequencies"
        lede="Why does a guitar string ring at a few sharp frequencies and not at any frequency at all? The second way to solve the wave equation answers it: look for shapes that stay the same and only grow and shrink."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A boundary value problem is a differential equation together with
            conditions at the edges of its region. Here the region is
            0 ≤ x ≤ L, and the string is fixed at both ends: u(0, t) = 0 and
            u(L, t) = 0 at all times.
          </p>
          <p>
            Separation of variables tries a solution that is a product of a
            function of x and a function of t:
          </p>
          <MathText value="u(x, t) \;=\; X(x)\,G(t)" display />
          <p>
            Put this into the wave equation and divide by c²XG. The left
            side, G″/(c²G), depends only on t. The right side, X″/X, depends
            only on x. Two functions of different variables can be equal
            everywhere only if both are the same constant. Call it −k². That
            gives two ODEs:
          </p>
          <MathText value="X'' + k^2 X = 0, \qquad G'' + c^2 k^2\, G = 0" display />
          <p>
            Both are the oscillator equation from the{' '}
            <LessonLink id="differential_equations" /> lesson. Its solutions
            are sines and cosines. The boundary conditions now do their job.
            X(0) = 0 keeps only sin(kx). X(L) = 0 needs sin(kL) = 0, so
            kL must be a whole multiple of π:
          </p>
          <MathText value="\begin{gathered} k_n = \frac{n\pi}{L}, \qquad f_n = \frac{n c}{2L}, \\ n = 1, 2, 3, \ldots \end{gathered}" display />
          <p>
            Each solution X<sub>n</sub> = sin(nπx/L) is a normal mode: a
            pattern in which every point moves at the same frequency
            f<sub>n</sub>. Mode n fits n half wavelengths between the ends, so
            its wavelength is λ<sub>n</sub> = 2L/n. It has n − 1 nodes inside
            the string, points that never move. Mode 1 is called the
            fundamental.
          </p>
          <p>
            Fig. 4 opens on n = 3: 750 Hz, a wavelength of 0.40 m and 2
            interior nodes. Before you press n = 4, predict all three
            readings. They are 1000 Hz, 0.30 m and 3 nodes: each step in n
            adds 250 Hz and one node, and the wavelength is 1.2 m divided by
            n. Then press n = 1 to see the fundamental of the worked example
            below, 250 Hz with no interior node at all.
          </p>
          <p>
            This list of allowed values is the first appearance of a pattern
            quantum mechanics repeats: confine a wave and only certain values
            survive. <LessonLink id="one_dimensional_potentials" /> uses it to
            find the energy levels of a trapped particle.
          </p>
        </Prose>

        <Worked
          title="The modes of the chapter's string"
          question="The 300 m/s string is 0.6 m long. Find its first three frequencies. What does the fundamental become if the tension is doubled?"
          steps={[
            { do: 'f1 = 300 / (2 × 0.6) = 250 Hz.', why: 'f = nc/2L with n = 1.' },
            { do: 'f2 = 500 Hz and f3 = 750 Hz.', why: 'f is proportional to n.' },
            { do: 'Doubling T multiplies c by √2: f1 = 250 × 1.414 = 353.6 Hz.', why: 'c = √(T/μ).' },
          ]}
          answer={<p>250, 500 and 750 Hz. Doubling the tension raises the fundamental to about 354 Hz, not to 500 Hz.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="modes"
            label="The first four normal modes"
            caption="Choose n. The solid and dashed curves are mode n at the two extremes of its swing, and the filled dots on the axis are its nodes, which never move. On the 0.6 m, 300 m/s string, mode n has frequency n × 250 Hz and wavelength 1.2 m divided by n. Mode 3 has two interior nodes, at 0.20 m and 0.40 m."
          >
            <WeModes />
          </Figure>

          <Takeaway>
            Fixed ends allow only sin(nπx/L), with frequencies f = nc/2L and
            wavelengths 2L/n. The boundary conditions turn a continuous
            problem into a list of allowed frequencies.
          </Takeaway>

          <Trap
            claim="A string fixed at both ends can ring at any frequency."
            truth="Only at its mode frequencies. Driven at 300 Hz, the 250 Hz string barely moves; at 250, 500 or 750 Hz it resonates. The same rule makes a resonator on a chip ring at a few chosen frequencies."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The string is shortened from 0.6 m to 0.3 m at the same tension. What is the new fundamental?"
          answer="f1 = 300 / (2 × 0.3) = 500 Hz. Halving the length doubles every mode frequency."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-fourier') && (
      <Part
        id="part-fourier"
        index={5}
        eyebrow="Fourier series"
        title="Any shape is a sum of modes"
        lede="How can a string plucked into a sharp triangle be made of smooth sine waves? Because the wave equation is linear, a sum of solutions is a solution, and with enough modes the sum can match any starting shape."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Linear means that if u<sub>1</sub> and u<sub>2</sub> are solutions,
            so is any combination a u<sub>1</sub> + b u<sub>2</sub>. So a
            string released from rest in shape f(x) moves as a sum of modes,
            each oscillating at its own frequency:
          </p>
          <MathText value="u(x, t) \;=\; \sum_{n=1}^{\infty} b_n \sin\frac{n\pi x}{L}\,\cos(2\pi f_n t)" display />
          <p>
            At t = 0 the cosines are 1, so the coefficients b<sub>n</sub> must
            build the starting shape. They are the Fourier sine coefficients
            of f (Kreyszig, Section 12.3):
          </p>
          <MathText value="b_n \;=\; \frac{2}{L}\int_0^L f(x)\,\sin\frac{n\pi x}{L}\,dx" display />
          <p>
            Each b<sub>n</sub> measures how much of mode n the shape contains.
            The integral works because two different modes multiplied together
            integrate to 0 over the string, the same way two perpendicular
            vectors have a dot product of 0. Writing a shape as a sum of
            perpendicular basis shapes is exactly how{' '}
            <LessonLink id="vectors_and_kets" /> writes a quantum state in a
            basis.
          </p>
          <p>
            A plucked string is pulled to height h at a point x = a and
            released. Its shape is a triangle, and the integral gives:
          </p>
          <MathText value="b_n \;=\; \frac{2hL^2}{n^2\pi^2\,a(L - a)}\,\sin\frac{n\pi a}{L}" display />
          <p>
            Two things follow. The coefficients fall as 1/n², so the low modes
            carry most of the motion. And if the pluck point is a node of mode
            n, then sin(nπa/L) = 0 and that mode is absent. Each mode&apos;s
            share of the energy is proportional to (n b<sub>n</sub>)².
          </p>
          <p>
            Fig. 5 opens on the middle pluck worked below, with 3 modes in
            the sum: b1 reads 0.811, b2 0.000, b3 −0.090, and the energy in
            mode 1 is 0.811. Press 1 mode, then 10 modes and 30 modes, and
            watch the solid curve close in on the corner of the dashed
            triangle. Then, before you move a / L to 0.25, guess which of the
            ten bars drops to zero. It is bar 4, because the quarter point is
            a node of mode 4, and the energy in mode 1 falls to 0.540. At
            a / L = 0.10 it is 0.215.
          </p>
        </Prose>

        <Worked
          title="A pluck in the middle"
          question="A string is plucked at its middle, a = L/2, to height h. Find b1, b2 and b3, and the share of the energy in mode 1."
          steps={[
            { do: 'With a = L/2, a(L − a) = L²/4, so bₙ = (8h / n²π²) sin(nπ/2).', why: 'Put a = L/2 into the formula.' },
            { do: 'b1 = 8h/π² = 0.811h.', why: 'sin(π/2) = 1.' },
            { do: 'b2 = 0.', why: 'sin(π) = 0: the middle is a node of mode 2.' },
            { do: 'b3 = −8h/9π² = −0.090h.', why: 'sin(3π/2) = −1.' },
            { do: 'Energy shares go as 1/n² for odd n; mode 1 has 1/(1 + 1/9 + 1/25 + …) = 8/π² = 0.811.', why: 'The odd sum 1 + 1/9 + 1/25 + … equals π²/8.' },
          ]}
          answer={<p>b1 = 0.811h, b2 = 0, b3 = −0.090h, and 81.1% of the energy is in the fundamental. With 1, 3, 10 and 30 modes the middle of the sum reaches 0.811h, 0.901h, 0.960h and 0.986h of the true height.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="pluck"
            label="A plucked string, built from its modes"
            caption="Top: the plucked triangle (dashed) and the sum of its first N modes (solid). Bottom: the coefficients b1 to b10, in units of the pluck height h; the bars beyond N are pale. Pluck in the middle: every even bar is exactly zero, because the middle is a node of every even mode. Add modes and the sum sharpens toward the triangle's corner. Move the pluck toward an end and the higher bars grow."
          >
            <WePluck />
          </Figure>

          <Takeaway>
            u = Σ b<sub>n</sub> sin(nπx/L) cos(2πf<sub>n</sub>t). The
            coefficients b<sub>n</sub> come from an integral, fall as 1/n² for
            a pluck, and vanish for modes with a node at the pluck point.
          </Takeaway>

          <RealWorld title="Why the pluck point changes the sound">
            A guitarist plucks near the bridge for a bright sound. At a
            tenth of the length, only 21.5% of the energy is in the
            fundamental, against 81.1% for a pluck in the middle. The rest
            is in the higher modes, which the ear hears as brightness.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A middle-plucked string is released. What shape does it have half a fundamental period later?"
          answer="The same triangle upside down. Only odd modes are present, and at half a period cos(2πfₙt) = cos(nπ) = −1 for every odd n, so every term changes sign."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-em') && (
      <Part
        id="part-em"
        index={6}
        eyebrow="Electromagnetic waves"
        title="Light obeys the same equation"
        lede="Why is light called an electromagnetic wave? Maxwell's equations for empty space combine into the wave equation, and the speed that comes out is the speed of light."
      >
        <Split>
        <div>
        <Prose>
          <p>
            The electric field E and the magnetic field B are vectors with a
            value at every point and time. In empty space, with no charges or
            currents, Maxwell&apos;s equations are:
          </p>
          <MathText value="\begin{gathered}\nabla\cdot\mathbf{E} = 0, \qquad \nabla\cdot\mathbf{B} = 0, \\ \nabla\times\mathbf{E} = -\frac{\partial \mathbf{B}}{\partial t}, \qquad \nabla\times\mathbf{B} = \mu_0\varepsilon_0\,\frac{\partial \mathbf{E}}{\partial t}\end{gathered}" display />
          <p>
            The constants μ0 and ε0 are the permeability and the permittivity
            of vacuum. Take the curl of the third equation and use the fourth.
            Each component of E then obeys the wave equation in three
            dimensions, and so does each component of B:
          </p>
          <MathText value="\begin{gathered} \nabla^2 \mathbf{E} \;=\; \mu_0\varepsilon_0\,\frac{\partial^2 \mathbf{E}}{\partial t^2}, \\ c \;=\; \frac{1}{\sqrt{\mu_0\varepsilon_0}} \;=\; 2.998 \times 10^8 \end{gathered}" display />
          <p>
            The speed comes out in metres per second. Maxwell computed this
            speed from electrical measurements in 1865, found it equal to the
            measured speed of light, and concluded that light is an
            electromagnetic wave.
          </p>
          <p>
            For a plane wave travelling along z, the two divergence equations
            force E and B to point across the direction of travel: the wave is
            transverse. E and B are at right angles to each other, in phase,
            and their sizes are fixed together: E0 = cB0. The intensity, the
            average power per square metre, is ½cε0E0².
          </p>
          <p>
            Fig. 6 opens at E0 = 100 V/m, the worked example below: B0 reads
            0.334 µT and the intensity 13.27 W/m². Before you move E0 to 200,
            predict both readings. B0 doubles to 0.667 µT, but the intensity
            reads 53.09 W/m², four times as much, because it goes as the
            square of the field.
          </p>
          <p>
            The direction in which E oscillates is the polarisation. A
            polariser at angle θ to it passes a fraction cos²θ of the
            intensity (Malus&apos;s law). Polarisation is also a common way
            to carry a qubit on a photon:{' '}
            <LessonLink id="polarisation_optics_and_detectors" /> builds on
            exactly this rule.
          </p>
        </Prose>

        <Worked
          title="Fields and intensity"
          question="A plane wave has an electric field amplitude of 100 V/m. Find B0 and the intensity. What field amplitude does sunlight at 1000 W/m² correspond to?"
          steps={[
            { do: 'B0 = 100 / (3.00 × 10⁸) = 3.34 × 10⁻⁷ T = 0.334 µT.', why: 'E0 = cB0.' },
            { do: 'I = ½ × 3.00 × 10⁸ × 8.85 × 10⁻¹² × 100² = 13.3 W/m².', why: 'I = ½cε0E0².' },
            { do: 'E0 = √(2 × 1000 / (cε0)) = 868 V/m.', why: 'Solve the intensity formula for E0.' },
          ]}
          answer={<p>0.334 µT and 13.3 W/m². Treated as a single plane wave, bright sunlight has E0 of about 868 V/m.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="emwave"
            label="A plane electromagnetic wave"
            caption="A wave travelling along z. The solid curve is E, oscillating up and down; the dashed curve is B, oscillating across, drawn on a slant. Both are at right angles to z and to each other, and they peak together. Move the E0 slider: B0 and the intensity follow. At 100 V/m, B0 is 0.334 µT and the intensity 13.3 W/m²."
          >
            <WeEmWave />
          </Figure>

          <Takeaway>
            In vacuum, E and B obey the wave equation with c = 1/√(μ0ε0). The
            wave is transverse, E ⟂ B, E0 = cB0, and the intensity is
            ½cε0E0².
          </Takeaway>

          <Trap
            claim="B0 is so small that the magnetic field hardly matters."
            truth="B0 is small in tesla because c is large, but the energy stored in the magnetic field equals the energy stored in the electric field. Each carries half of the wave's energy."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Vertically polarised light meets a polariser turned 60° from vertical. What fraction of the intensity passes?"
          answer="cos²60° = 0.5² = 0.25, a quarter."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-quantum') && (
      <Part
        id="part-quantum"
        index={7}
        eyebrow="In quantum technology"
        title="Resonators, cavities and a particle in a box"
        lede="What does a vibrating string have to do with a quantum computer? The boundary value problem of part 04 sets the frequencies of the devices that read out and connect qubits, and it reappears in quantum mechanics itself."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A superconducting qubit is read out through a resonator: a strip
            of metal on a chip, a coplanar waveguide, typically a few
            millimetres long. Take one that is open at both ends, a half-wave
            resonator; other designs short one end, which changes the
            condition there but not the method. A microwave travels along
            the strip and reflects from each end. At an open end the current
            must be zero, the same condition as a fixed end of the string. So
            the current in mode n is shaped like sin(nπx/L), and only the mode
            frequencies ring.
          </p>
          <p>
            The wave is slower on a chip than in vacuum, because part of its
            field is in the substrate. The effective permittivity
            ε<sub>eff</sub> measures this. For a line on a thick substrate of
            relative permittivity ε<sub>r</sub>, a first estimate is
            ε<sub>eff</sub> = (1 + ε<sub>r</sub>)/2: half the field in the
            substrate, half in vacuum. The speed is c/√ε<sub>eff</sub>, and
          </p>
          <MathText value="f_n \;=\; \frac{n\,c}{2L\sqrt{\varepsilon_{\text{eff}}}}" display />
          <p>
            Fig. 7 opens on the worked line below, 10.0 mm on silicon:
            ε<sub>eff</sub> reads 6.35 and f<sub>1</sub> 5.95 GHz. Predict
            f<sub>1</sub> before you halve L to 5.0 mm. It reads 11.90 GHz:
            halving the length doubles every frequency. Set L to 8.5 mm to
            check the worked answer, 7.00 GHz, then press Vacuum at 10.0 mm:
            14.99 GHz, faster because nothing slows the wave.
          </p>
          <p>
            An optical cavity is two mirrors facing each other. The light
            field must be zero at each mirror, so the allowed wavelengths are
            again 2L/n, and neighbouring modes are c/2L apart in frequency.
            This spacing is the free spectral range. For a 1 cm cavity it is
            14.99 GHz, and light at 1550 nm sits near mode number 12,903.
          </p>
          <p>
            The particle in a box, one of the first problems in{' '}
            <LessonLink id="one_dimensional_potentials" />, has the same
            shapes. An electron confined between two walls has a wavefunction
            that must be zero at both walls, so it is sin(nπx/L). The
            difference is the energy. For matter, energy grows as the square
            of the wavenumber, so E<sub>n</sub> = n²h²/8mL² grows as n², not
            as n. In a box 1 nm wide the lowest energy is 0.376 eV and the next
            is 1.50 eV.
          </p>
        </Prose>

        <Worked
          title="Designing a readout resonator"
          question="A half-wave line on silicon (relative permittivity 11.7) is 10 mm long. Find its fundamental frequency. What length puts the fundamental at 7 GHz?"
          steps={[
            { do: 'εeff = (1 + 11.7)/2 = 6.35, so √εeff = 2.520.', why: 'The half-and-half estimate.' },
            { do: 'f1 = 2.998 × 10⁸ / (2 × 0.010 × 2.520) = 5.95 GHz.', why: 'f = c / (2L√εeff) with n = 1.' },
            { do: 'L = c / (2 × 7 × 10⁹ × 2.520) = 8.50 mm.', why: 'Solve the same formula for L.' },
          ]}
          answer={<p>5.95 GHz, and 8.50 mm for 7 GHz. Real designs refine ε<sub>eff</sub> with the strip&apos;s exact widths and add the effect of what is coupled to the ends, but the first estimate already lands in the right band.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="resonator"
            label="A half-wave resonator on a chip"
            caption="A strip of length L, open at both ends. The curves are the current in modes 1 (solid) and 2 (dashed), zero at each open end like a fixed string. Move the L slider and switch the substrate. A 10 mm line on silicon rings at 5.95 GHz and 11.90 GHz; the same line in vacuum would ring at 14.99 GHz. Shorter lines ring higher."
          >
            <WeResonator />
          </Figure>

          <Takeaway>
            A resonator&apos;s modes are f = nc/(2L√ε<sub>eff</sub>). Cavities and
            the particle in a box have the same sin(nπx/L) shapes; for matter
            the energies grow as n².
          </Takeaway>

          <RealWorld title="Readout resonators">
            Each qubit on a superconducting chip usually has its own readout
            resonator, set to its own frequency, typically between 6 and 8
            GHz, so many can be read on one line. The{' '}
            <LessonLink id="superconducting_chip" /> lesson shows how the
            qubit shifts the resonator&apos;s frequency.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A 1 cm optical cavity is made 2 cm long. What is its new free spectral range?"
          answer="c/2L = 2.998 × 10⁸ / 0.04 = 7.49 GHz, half the old 14.99 GHz. Longer cavities have more closely spaced modes."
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
        lede="Could you say what each result in this chapter rests on? Seven claims, each next to the rule or the figure that supports it."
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
            The wave equation comes from Newton&apos;s law or from Maxwell&apos;s
            equations. Solve it as travelling shapes, or with boundary
            conditions as a sum of modes at f = nc/2L.
          </Takeaway>

          <SelfCheck
            question="A 0.6 m string has a fundamental of 250 Hz. What is the wave speed on it?"
            answer="c = 2L f1 = 2 × 0.6 × 250 = 300 m/s."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below plucks the 0.6 m string anywhere you like, builds it from up to 30 modes, runs it forward in time, and turns a resonator&apos;s length into its frequencies. Next in the course is <LessonLink id="statistics_and_noise" />, which adds the randomness that every real measurement of these waves carries.</>}
        settled={[
          'Read a PDE and check a solution by partial differentiation.',
          'Derive the wave equation for a string, with c = √(T/μ).',
          'Follow a released shape with d\'Alembert\'s solution.',
          'Find normal modes and frequencies from the boundary conditions.',
          'Write a plucked string as a Fourier sine series.',
          'Relate E, B and intensity in a light wave, and size a resonator.',
        ]}
        deferred={[
          {
            k: 'Next',
            v: <><LessonLink id="statistics_and_noise" />: Gaussian noise, the central limit theorem and thermal fluctuations, the randomness on top of these signals.</>,
          },
          {
            k: 'Quantum mechanics',
            v: <>The Schrödinger equation is a PDE too, solved by the same separation of variables. <LessonLink id="one_dimensional_potentials" /> solves wells, barriers and the particle in a box with it.</>,
          },
          {
            k: 'Further reading',
            v: 'Kreyszig, Advanced Engineering Mathematics, 10th ed., Sections 12.2 to 12.4 (the vibrating string, separation of variables with Fourier series, d\'Alembert\'s solution). Arfken and Weber, Mathematical Methods for Physicists, the chapter on partial differential equations.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
