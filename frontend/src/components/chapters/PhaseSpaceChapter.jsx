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
import PsPoint from './figures/PsPoint.jsx'
import PsMarginals from './figures/PsMarginals.jsx'
import PsGaussians from './figures/PsGaussians.jsx'
import PsFock from './figures/PsFock.jsx'
import PsCat from './figures/PsCat.jsx'
import PsWignerQ from './figures/PsWignerQ.jsx'
import PsHomodyne from './figures/PsHomodyne.jsx'
import './chapters.css'

/**
 * Phase Space and Tomography, QTM 08 Introduction to Quantum Sensing
 * (AICTE syllabus: tomography; Wigner, P and Husimi Q functions).
 *
 * Follows Gerry and Knight, Introductory Quantum Optics, the chapter on
 * quantum distribution theory; Schleich, Quantum Optics in Phase Space;
 * Leonhardt, Measuring the Quantum State of Light; and Lvovsky and Raymer,
 * Rev. Mod. Phys. 81, 299 (2009) for homodyne tomography.
 *
 * Notation shared with States of Light, Quantum Photodetection and The
 * Quantum Harmonic Oscillator (whose ξ is x here): x = (a + a†)/√2,
 * p = (a − a†)/(i√2), [x, p] = i, vacuum Var(x) = ½, ∫W dx dp = 1,
 * |α⟩ centred at (√2 Re α, √2 Im α), Var(x) = e^(−2r)/2 for squeezing r.
 *
 * Eight parts on four pages:
 *
 *  - 01 a classical point and a quantum blob.
 *  - 02 the Wigner function and its marginals.
 *  - 03 Gaussian states: vacuum, coherent, squeezed, thermal.
 *  - 04 number states and negative values.
 *  - 05 cat states, fringes and loss.
 *  - 06 the Husimi Q and Glauber-Sudarshan P functions.
 *  - 07 homodyne tomography.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/sensing/phaseSpace.js; the chapter test pins
 * them against it.
 */

const FIGURES = ['point', 'marginals', 'gaussians', 'fock', 'cat', 'wq', 'homodyne']

const RECORD = [
  { k: 'Assumes', v: <>The <LessonLink id="quantum_harmonic_oscillator" /> (ladder operators, number and coherent states) and <LessonLink id="density_matrices" /> lessons, and from this course <LessonLink id="states_of_light" />.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A quantum state of light cannot be a point (x, p). Its picture in phase space is a spread of width at least the vacuum\'s, 1/√2 in each direction.', rests: 'Δx Δp ≥ ½ in these units. A coherent state with |α| = 2 has Δx Δp = 0.50 wherever it is on its orbit (Fig. 1).' },
  { claim: 'The Wigner function W(x, p) integrates to 1, and its shadows along any direction are the true quadrature distributions.', rests: '∫W dp = P(x). For the squeezed state, P(x = 0) = 0.930 and P(p = 0) = 0.342 (Fig. 2).' },
  { claim: 'Vacuum, coherent, squeezed and thermal light have Gaussian Wigner functions. Squeezing narrows one direction below the vacuum and widens the other.', rests: 'r = 0.5 gives Var(x) = 0.184 and Var(p) = 1.359, 4.34 dB below the vacuum. Thermal n̄ = 1 gives 1.5 in both (Fig. 3).' },
  { claim: 'W can be negative. Every number state |n⟩ has W(0, 0) = (−1)ⁿ/π, and negativity is a sign of light with no classical description.', rests: 'W(0, 0) = −0.318 for |1⟩. Its negative volume is about 0.21 (Fig. 4).' },
  { claim: 'A cat state has interference fringes between its two blobs. Loss fades the fringes by exp(−2(1 − η)|α|²) long before it moves the blobs.', rests: 'For α = 2, losing 10% of the light leaves 0.449 of the fringes, and W(0, 0) falls from 0.318 to 0.143 (Fig. 5).' },
  { claim: 'Q is W smoothed by the vacuum and is never negative; P is W sharpened by the vacuum and exists as a probability only for classical light.', rests: 'Variances step by ½: thermal light has 2, 1.5 and 1 in Q, W and P. Squeezed light would need −0.316 in P (Fig. 6).' },
  { claim: 'Homodyne detection at many phases measures many shadows of W, and maximum likelihood rebuilds ρ from them.', rests: 'For |1⟩ at 6 phases, fidelity 0.968, 0.988 and 0.996 with 100, 1,000 and 10,000 shots per phase. One phase is not enough (Fig. 7).' },
]

export default function PhaseSpaceChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('phase_space_and_tomography', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="phase_space_and_tomography"
        title="Phase Space and Tomography"
        lede="A classical oscillator is a point that goes round in a plane of position and momentum. A quantum state of light cannot be a point, but it can still be drawn in that plane. This lesson draws it three ways, shows where the quantum drawing goes negative, and then rebuilds a state from nothing but measured data."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Explain why a quantum state has a spread in phase space, not a point.</li>
            <li>Read a Wigner function and get quadrature distributions from it.</li>
            <li>Recognise vacuum, coherent, squeezed and thermal states by their Gaussians.</li>
            <li>Say why a negative Wigner value means non-classical light.</li>
            <li>Predict how loss fades the fringes of a cat state.</li>
            <li>Relate the Wigner, Husimi Q and Glauber-Sudarshan P functions.</li>
            <li>Describe homodyne tomography and what limits its fidelity.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-point-and-blob') && (
      <Part
        id="part-point-and-blob"
        index={1}
        eyebrow="Why phase space"
        title="A classical point and a quantum blob"
        lede="Classical mechanics describes an oscillator by two numbers. Quantum mechanics does not allow both numbers to be sharp."
      >
        <Split>
        <Prose>
          <p>
            A classical oscillator at any moment has a position x and a
            momentum p. Plot p against x and the state is a single point.
            This plane is called phase space. As time passes, the point goes
            round a circle.
          </p>
          <p>
            One mode of light is an oscillator too. Its two coordinates are
            called quadratures: x is the part of the field in step with a
            reference wave, and p the part a quarter of a cycle behind. We
            use the units of the <LessonLink id="quantum_harmonic_oscillator" />{' '}
            lesson:
          </p>
          <MathText value="x = \frac{a + a^\dagger}{\sqrt{2}}, \qquad p = \frac{a - a^\dagger}{i\sqrt{2}}, \qquad [x, p] = i" display />
          <p>
            Here a and a† are the lowering and raising operators. Because x
            and p do not commute, they obey an uncertainty relation:
          </p>
          <MathText value="\Delta x\, \Delta p \;\ge\; \tfrac{1}{2}" display />
          <p>
            Δx is the standard deviation of x over many measurements, and Δp
            likewise. So no quantum state is a point. The vacuum, the state
            with no photons, has Δx = Δp = 1/√2. A coherent state |α⟩ is the
            vacuum moved to the centre (√2 Re α, √2 Im α). It goes round the
            same circle as a classical oscillator, carrying its spread with
            it.
          </p>
          <p>
            We still want one picture of the state in this plane. The rest of
            the lesson builds that picture.
          </p>
        </Prose>

        <Figure
          id="point"
          label="A classical point and a coherent state"
          caption="The dashed circle is the classical orbit of radius 2√2. The black dot is where a classical oscillator would be at time ωt. The shading is the coherent state's Wigner function (part 02), a blob centred on the dot; the solid ring marks its width 1/√2. Drag ωt: the blob follows the dot and never shrinks, and Δx Δp stays 0.50."
        >
          <PsPoint />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Where is |α⟩ with α = 2?"
          question="A coherent state has α = 2. Where is its centre in phase space, how wide is it, and what is Δx Δp?"
          steps={[
            { do: 'Centre: (√2 × 2, √2 × 0) = (2.83, 0).', why: 'A coherent state is centred at (√2 Re α, √2 Im α).' },
            { do: 'Var(x) = Var(p) = ½, so Δx = Δp = 0.707.', why: 'A coherent state has the vacuum\'s spread.' },
            { do: 'Δx Δp = 0.707 × 0.707 = 0.50.', why: 'The smallest product the uncertainty relation allows.' },
          ]}
          answer={<p>The centre is at (2.83, 0), the spread is 0.707 in each direction, and Δx Δp = 0.50. A coherent state is as close to a classical point as quantum mechanics allows.</p>}
        />

        <Rail>
          <Takeaway>
            Phase space is the plane of x and p. A quantum state is a spread
            in it, never a point: Δx Δp ≥ ½. A coherent state is the vacuum
            spread, moved to (√2 Re α, √2 Im α).
          </Takeaway>

          <Trap
            claim="A coherent state is a point that the uncertainty principle blurs a little."
            truth="There is no hidden point underneath. Measure x many times and the results genuinely scatter with Δx = 0.707. The blob is the state."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A coherent state has α = 3i. Where is its centre?"
          answer="(√2 × 0, √2 × 3) = (0, 4.24): straight up the p axis, with the same spread 0.707 in each direction."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-wigner') && (
      <Part
        id="part-wigner"
        index={2}
        eyebrow="The Wigner function"
        title="A picture whose shadows are probabilities"
        lede="The Wigner function is a function on phase space built from the state. It is not a probability, but every one of its shadows is."
      >
        <Split>
        <Prose>
          <p>
            For a pure state with wavefunction ψ(x), the Wigner function is
          </p>
          <MathText value="W(x, p) = \frac{1}{\pi} \int \psi^*(x + y)\, \psi(x - y)\, e^{2ipy}\, dy" display />
          <p>
            For a mixed state, replace ψ*(x + y)ψ(x − y) by the density matrix
            element ⟨x − y|ρ|x + y⟩. W is real, and it holds exactly the same
            information as ρ: one can be computed from the other.
          </p>
          <p>
            Its total is 1:
          </p>
          <MathText value="\iint W(x, p)\, dx\, dp = 1" display />
          <p>
            The key property is about its marginals. A marginal is what is
            left after adding up over one variable. Add W over p and you get
            the probability density of x; add it over x and you get the
            probability density of p:
          </p>
          <MathText value="\int W(x, p)\, dp = P(x), \qquad \int W(x, p)\, dx = P(p)" display />
          <p>
            The same holds for any direction. The quadrature at angle θ is
            x<sub>θ</sub> = x cos θ + p sin θ, and the shadow of W along that
            direction is the distribution of x<sub>θ</sub>. Part 07 measures
            exactly these shadows.
          </p>
          <p>
            For the vacuum, W is a round Gaussian:
          </p>
          <MathText value="W_0(x, p) = \frac{1}{\pi}\, e^{-x^2 - p^2}" display />
        </Prose>

        <Figure
          id="marginals"
          label="The Wigner function and its two shadows"
          caption="Top: the Wigner function. Accent shading is positive, grey shading negative. Below it: P(x), the shadow summed over p, then P(p), the shadow summed over x. Choose Squeezed: P(x) is tall and narrow and P(p) low and wide. Choose Fock |1⟩: W is negative at the centre, yet both shadows are zero there, never negative. Choose Cat: P(p) has fringes, the shadow of the cat's interference."
        >
          <PsMarginals />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Reading a shadow"
          question="The vacuum has W = (1/π) exp(−x² − p²). What is P(x = 0)? A squeezed state has Var(x) = 0.184. What is its P(x = 0)?"
          steps={[
            { do: 'P(x) = ∫ (1/π) exp(−x² − p²) dp = (1/√π) exp(−x²).', why: '∫ exp(−p²) dp = √π.' },
            { do: 'Vacuum: P(0) = 1/√π = 0.564.', why: 'Put x = 0.' },
            { do: 'A Gaussian of variance V peaks at 1/√(2πV). With V = 0.184: 1/√(2π × 0.184) = 0.930.', why: 'The squeezed state\'s x shadow is a narrower Gaussian.' },
          ]}
          answer={<p>0.564 for the vacuum and 0.930 for the squeezed state. The figure shows 0.930 for P(x = 0) and 0.342 for P(p = 0), where the state is wider.</p>}
        />

        <Rail>
          <Takeaway>
            W(x, p) holds all of ρ and integrates to 1. Its shadow along any
            direction θ is the probability distribution of the quadrature
            x<sub>θ</sub>.
          </Takeaway>

          <Trap
            claim="W(x, p) is the probability of having position x and momentum p."
            truth="No state has sharp x and p together, so there is no such probability. W can even be negative. Only its shadows are probabilities."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A Wigner function is symmetric under x → −x. What can you say about P(x)?"
          answer="P(x) is symmetric too: P(−x) = P(x), because adding up over p does not change the symmetry in x. So ⟨x⟩ = 0."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-gaussians') && (
      <Part
        id="part-gaussians"
        index={3}
        eyebrow="Gaussian states"
        title="Vacuum, coherent, squeezed and thermal light"
        lede="Four of the most common states of light all have Gaussian Wigner functions. They differ only in where the Gaussian sits and how wide it is in each direction."
      >
        <Split>
        <Prose>
          <p>
            A Gaussian state is one whose Wigner function is a Gaussian. It is
            fixed by its centre and by its variances. These four are the ones
            the <LessonLink id="states_of_light" /> lesson introduced.
          </p>
          <p>
            The vacuum is round, centred at the origin, with variance ½ in
            every direction. A coherent state is the same round Gaussian,
            moved to (√2 Re α, √2 Im α).
          </p>
          <p>
            A squeezed state is narrower than the vacuum in one direction and
            wider in the other. With squeezing parameter r,
          </p>
          <MathText value="\mathrm{Var}(x) = \tfrac{1}{2}e^{-2r}, \qquad \mathrm{Var}(p) = \tfrac{1}{2}e^{2r}" display />
          <p>
            The product of the two standard deviations is still ½, so a pure
            squeezed state sits right at the uncertainty limit. Squeezing is
            quoted in decibels below the vacuum: 10 log<sub>10</sub>(½ / Var).
          </p>
          <p>
            Thermal light, from a hot object, is round but wider than the
            vacuum. With mean photon number n̄, each quadrature has variance
            n̄ + ½. Its W at the origin is 1/(π(2n̄ + 1)), lower than the
            vacuum&apos;s because the same total volume is spread wider.
          </p>
        </Prose>

        <Figure
          id="gaussians"
          label="Four Gaussian states"
          caption="Each map is the Wigner function on the same colour scale, peak 1/π. The dashed circle is the vacuum's one standard deviation, radius 1/√2, drawn at the state's centre. Vacuum and Coherent fill it exactly. Squeezed is an ellipse thinner than the circle along x and longer along p: 4.34 dB below the vacuum. Thermal is a wider, paler circle."
        >
          <PsGaussians />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How much squeezing"
          question="A squeezed state has r = 0.5. Find Var(x), Var(p) and the squeezing in dB. What r gives 10 dB?"
          steps={[
            { do: 'Var(x) = ½ exp(−1) = 0.184 and Var(p) = ½ exp(1) = 1.359.', why: 'Put r = 0.5 in the formulas.' },
            { do: 'Squeezing = 10 log10(0.5 / 0.184) = 10 log10(e) = 4.34 dB.', why: 'The ratio to the vacuum is exp(2r) = exp(1).' },
            { do: 'For 10 dB, exp(2r) = 10, so r = ln(10)/2 = 1.15.', why: 'dB = 20 r log10(e) = 8.69 r.' },
          ]}
          answer={<p>Var(x) = 0.184, Var(p) = 1.359, 4.34 dB. 10 dB needs r = 1.15, and 15 dB, the record for squeezed light, needs r = 1.73.</p>}
        />

        <Rail>
          <Takeaway>
            Gaussian states are set by a centre and variances. Vacuum and
            coherent: ½ each way. Squeezed: ½ e<sup>−2r</sup> and
            ½ e<sup>2r</sup>. Thermal: n̄ + ½ each way.
          </Takeaway>

          <RealWorld title="Squeezed light in LIGO">
            The LIGO and Virgo gravitational-wave detectors inject squeezed
            vacuum into their interferometers to lower the quantum noise in
            the measured quadrature. The <LessonLink id="quantum_limits" />{' '}
            lesson explains why that beats the standard quantum limit.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Thermal light with n̄ = 1: what are Var(x) and W(0, 0)?"
          answer="Var(x) = 1 + ½ = 1.5, and W(0, 0) = 1/(π × 3) = 0.106, a third of the vacuum's 0.318."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-negativity') && (
      <Part
        id="part-negativity"
        index={4}
        eyebrow="Negative values"
        title="Number states go negative"
        lede="Gaussian states have positive Wigner functions. A state with a definite number of photons does not."
      >
        <Split>
        <Prose>
          <p>
            A number state |n⟩, also called a Fock state, has exactly n
            photons. Its Wigner function is a set of rings around the origin:
          </p>
          <MathText value="W_n(x, p) = \frac{(-1)^n}{\pi}\, e^{-(x^2+p^2)}\, L_n\!\left(2(x^2+p^2)\right)" display />
          <p>
            L<sub>n</sub> is the Laguerre polynomial of degree n. At the origin
            L<sub>n</sub>(0) = 1, so
          </p>
          <MathText value="W_n(0, 0) = \frac{(-1)^n}{\pi}" display />
          <p>
            For the single-photon state |1⟩, W(0, 0) = −1/π = −0.318. A
            probability cannot be negative, so W is called a quasi-probability.
            Its shadows stay non-negative, as part 02 showed.
          </p>
          <p>
            Negativity has a meaning. If W were a true probability
            everywhere, the state&apos;s quadrature statistics could be
            imitated by a classical random point in phase space. A negative
            region rules that out. Hudson&apos;s theorem adds that the only
            pure states with W ≥ 0 everywhere are the Gaussian ones.
          </p>
          <p>
            One way to measure how negative W is: the negative volume, half
            of ∫|W| dx dp − 1. It is 0 for every Gaussian state and about
            0.21 for |1⟩.
          </p>
        </Prose>

        <Figure
          id="fock"
          label="Wigner functions of number states"
          caption="The map is W for |n⟩, grey where it is negative. The plot below is the cut W(x, 0) along the x axis. Choose |0⟩: a positive Gaussian. |1⟩: a negative centre with a positive ring, W(0, 0) = −0.318. |2⟩: positive centre, negative ring, positive outer ring. The centre alternates in sign, and the negative volume grows with n."
        >
          <PsFock />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The centre of |1⟩ and |2⟩"
          question="Find W(0, 0) for |1⟩ and |2⟩. Why does P(x = 0) stay 0 for |1⟩ although W is negative there?"
          steps={[
            { do: 'W1(0, 0) = (−1)¹/π = −0.318. W2(0, 0) = +1/π = 0.318.', why: 'Wn(0, 0) = (−1)ⁿ/π.' },
            { do: 'For |1⟩, ψ1(x) ∝ x exp(−x²/2), so P(0) = |ψ1(0)|² = 0.', why: 'The first excited state has a node at x = 0.' },
            { do: 'Along the line x = 0, W is negative near p = 0 and positive further out, and the two cancel exactly.', why: 'The shadow adds W over all p.' },
          ]}
          answer={<p>−0.318 for |1⟩ and +0.318 for |2⟩. The negative centre of |1⟩ is cancelled by its positive ring in every shadow, so no measured distribution is ever negative.</p>}
        />

        <Rail>
          <Takeaway>
            W can be negative: W<sub>n</sub>(0, 0) = (−1)ⁿ/π. Negative values
            mean no classical random point can mimic the state. Pure states
            with W ≥ 0 are Gaussian.
          </Takeaway>

          <RealWorld title="A measured negative Wigner function">
            Lvovsky and co-workers rebuilt the Wigner function of a single
            photon in 2001, by the tomography of part 07. Detector loss fills
            in the negative dip, so seeing W(0, 0) below zero needs efficient
            detectors and careful accounting for their loss.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Is W(0, 0) for |3⟩ positive or negative, and what is it?"
          answer="Negative: (−1)³/π = −0.318. Every odd number state has a negative centre of the same size."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-cats') && (
      <Part
        id="part-cats"
        index={5}
        eyebrow="Cat states"
        title="Two blobs, fringes between them, and what loss does"
        lede="A superposition of two coherent states has an interference pattern in phase space. It is the most fragile feature a state of light can have."
      >
        <Split>
        <Prose>
          <p>
            A cat state is a superposition of two coherent states on opposite
            sides of the origin. The even cat, with α real, is
          </p>
          <MathText value="|\mathrm{cat}_+\rangle \;\propto\; |\alpha\rangle + |{-\alpha}\rangle" display />
          <p>
            Its Wigner function has three parts. Two positive Gaussians sit at
            x = ±√2 α. Between them, on the p axis, runs a pattern of stripes
            that change sign: the interference fringes. They are the part of W
            that says the state is one superposition, not a coin toss between
            two coherent states. For the even cat, W(0, 0) = +1/π, and for
            α = 2 the deepest negative value is about −0.24.
          </p>
          <p>
            Now let the light pass through a beam splitter of transmission η,
            losing the fraction 1 − η. The blobs move in a little, from √2 α to
            √(2η) α. The fringes fade much faster, by the factor
          </p>
          <MathText value="e^{-2(1-\eta)|\alpha|^2}" display />
          <p>
            For α = 2 and 10% loss this is e<sup>−0.8</sup> = 0.449: more than
            half the fringes are gone. The factor depends on |α|², so a bigger
            cat is more fragile. This is decoherence in a picture: a little
            loss turns the superposition into something close to a mixture.
          </p>
        </Prose>

        <Figure
          id="cat"
          label="An even cat state and loss"
          caption="The map is W for the even cat with α = 2: two blobs at x = ±2.83 and grey and accent fringes between them. The plot below is the cut W(0, p) through the fringes. Drag η down from 1: at 0.9, W(0, 0) falls from 0.318 to 0.143 and the fringe factor reads 0.449; at 0.5 the fringes are almost gone, while the blobs are still clear."
        >
          <PsCat />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How much loss a cat can take"
          question="An even cat with α = 2 loses 5% of its light, then 10%. How much of the fringes survives each time? What is W(0, 0) after 10% loss?"
          steps={[
            { do: '5%: exp(−2 × 0.05 × 4) = exp(−0.4) = 0.670.', why: 'Fringe factor exp(−2(1 − η)|α|²) with η = 0.95.' },
            { do: '10%: exp(−0.8) = 0.449.', why: 'η = 0.9.' },
            { do: 'W(0, 0) ≈ 0.449 / π = 0.143.', why: 'At the origin W is all fringe; the blobs\' own share, exp(−7.2)/π, is negligible.' },
          ]}
          answer={<p>67% of the fringes survive 5% loss and 45% survive 10%. W(0, 0) drops from 0.318 to 0.143, which is what the figure shows at η = 0.9.</p>}
        />

        <Rail>
          <Takeaway>
            A cat state&apos;s fringes are its quantum part. Loss of 1 − η
            shrinks them by exp(−2(1 − η)|α|²), so bigger cats decohere
            faster.
          </Takeaway>

          <RealWorld title="Watching a cat decohere">
            Deléglise and co-workers at the École Normale Supérieure measured
            the Wigner function of a cat state of microwave photons in a
            cavity in 2008, and watched its fringes fade as photons leaked
            out. The <LessonLink id="bosonic_codes" /> lesson uses cat states
            to store a qubit.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A cat with α = 3 loses 10% of its light. How much of the fringes survives, compared with 0.449 for α = 2?"
          answer="exp(−2 × 0.1 × 9) = exp(−1.8) = 0.165. |α|² went from 4 to 9, so the exponent went from 0.8 to 1.8, and the larger cat keeps far less."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-q-and-p') && (
      <Part
        id="part-q-and-p"
        index={6}
        eyebrow="Q and P"
        title="Two more pictures: one never negative, one rarely a function"
        lede="The Wigner function is one of a family. Smoothing it gives the Husimi Q function; sharpening it gives the Glauber-Sudarshan P function."
      >
        <Split>
        <Prose>
          <p>
            The Husimi Q function is the overlap of the state with a coherent
            state at each point:
          </p>
          <MathText value="Q(x, p) = \frac{1}{2\pi}\, \langle \alpha | \rho | \alpha \rangle, \qquad \alpha = \frac{x + ip}{\sqrt{2}}" display />
          <p>
            Because ⟨α|ρ|α⟩ is a probability, Q is never negative. It is W
            smoothed by a Gaussian of the vacuum&apos;s width, which blurs
            away negative regions and fine fringes. Q also has a direct
            meaning: it is the distribution of outcomes when both quadratures
            are measured at once, by the heterodyne detector of{' '}
            <LessonLink id="quantum_photodetection" />.
          </p>
          <p>
            The Glauber-Sudarshan P function goes the other way. It writes
            the state as a mixture of coherent states:
          </p>
          <MathText value="\rho = \int P(\alpha)\, |\alpha\rangle\langle\alpha|\, d^2\alpha" display />
          <p>
            For a coherent state, P is a single sharp spike. For thermal
            light it is a Gaussian. When P is an ordinary probability
            density, the light is a mixture of coherent states, and that is
            the usual definition of classical light. For squeezed light,
            number states and cats, P is not a function at all: it is more
            singular than a spike.
          </p>
          <p>
            The three belong to one family. For Gaussian states the rule is
            simple: each step from P to W to Q adds ½ to every variance.
          </p>
        </Prose>

        <Figure
          id="wq"
          label="The Wigner and Husimi Q functions of the same state"
          caption="Left: W. Right: Q of the same state, each scaled to its own peak. Choose Fock |1⟩: W is grey at the centre, lowest value −0.318; Q is a positive ring that is exactly zero at the centre. Choose Cat: W's fringes vanish in Q, which shows only the two blobs. Choose Squeezed: Q is a fatter ellipse. The lowest Q is 0.000 every time."
        >
          <PsWignerQ />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Variances in P, W and Q"
          question="Thermal light with n̄ = 1 has Var(x) = 1.5 in W. What is the variance in Q and in P? Squeezed light with r = 0.5 has Var(x) = 0.184 in W. What would P need?"
          steps={[
            { do: 'Thermal: Q has 1.5 + 0.5 = 2.0, P has 1.5 − 0.5 = 1.0.', why: 'Each step adds or removes ½.' },
            { do: 'Squeezed: Q has 0.184 + 0.5 = 0.684.', why: 'Q always exists.' },
            { do: 'Squeezed: P would need 0.184 − 0.5 = −0.316.', why: 'A negative variance is impossible for a probability density.' },
          ]}
          answer={<p>Thermal light has variances 1.0, 1.5 and 2.0 in P, W and Q: P is a real Gaussian, so it is classical. Squeezed light would need −0.316 in P, so it has no P function and is non-classical.</p>}
        />

        <Rail>
          <Takeaway>
            Q = W smoothed: never negative, the heterodyne distribution. P =
            W sharpened: a probability only for classical light. For
            Gaussians, P to W to Q adds ½ to each variance.
          </Takeaway>

          <Trap
            claim="Q is never negative, so Q shows that every state is classical."
            truth="Q is non-negative for every state, quantum or not, so it cannot tell them apart. The smoothing that removes negativity also removes the evidence."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A coherent state has variance ½ in W. What are its variances in Q and in P, and what does the P value mean?"
          answer="Q: ½ + ½ = 1. P: ½ − ½ = 0. A variance of 0 is a single spike: the coherent state is one point of the P picture, the boundary case of classical light."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-tomography') && (
      <Part
        id="part-tomography"
        index={7}
        eyebrow="Tomography"
        title="Rebuilding a state from its shadows"
        lede="No single measurement shows W. But every shadow of W can be measured, and enough shadows fix the state."
      >
        <Split>
        <Prose>
          <p>
            A homodyne detector mixes the light with a strong reference beam,
            the local oscillator, and measures one quadrature
            x<sub>θ</sub> per shot. The phase θ of the local oscillator sets
            which quadrature. Repeat many shots and the histogram approaches
            the shadow of W along θ (part 02).
          </p>
          <p>
            Homodyne tomography measures histograms at many phases and finds
            the state that best explains all of them. In 1993 Smithey and
            co-workers did this for squeezed light, using the inverse Radon
            transform that medical CT scanners use. Today the usual method is
            maximum likelihood: start from a guess ρ and repeatedly adjust it
            so the predicted histograms match the measured ones, keeping ρ a
            valid density matrix throughout. The lab uses the iterative
            version due to Lvovsky.
          </p>
          <p>
            The result is judged by its fidelity with the true state,
            F = ⟨ψ|ρ|ψ⟩ for a pure truth, 1 for a perfect match. For |1⟩ at 6
            phases the lab&apos;s reconstruction gives 0.968 with 100 shots
            per phase, 0.988 with 1,000 and 0.996 with 10,000. The rebuilt
            W(0, 0) at 1,000 shots per phase is −0.311, against −0.318.
          </p>
          <p>
            The phases matter as well as the shots. One phase is a single
            shadow, and many states share it: the even cat rebuilt from one
            phase scores 0.191. The cat&apos;s fringes show up in the p
            shadow, at 90°. Phases at 0°, 60° and 120° miss it and score
            0.619; 6 phases, which include 90°, score 0.974.
          </p>
        </Prose>

        <Figure
          id="homodyne"
          label="One phase of homodyne data"
          caption="The cyan bars are a histogram of 1,000 seeded homodyne shots; the line is the true distribution of the quadrature at that phase. Choose Cat at 0°: two separate humps, one per blob. At 90°: a comb of fringes, the shadow of the interference. Choose Fock |1⟩: the same two-humped shape at every phase, because |1⟩ has no preferred direction."
        >
          <PsHomodyne />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How many shots for a good |1⟩"
          question="You rebuild |1⟩ from 6 phases. At 100 shots per phase the fidelity is 0.968; at 1,000 it is 0.988; at 10,000 it is 0.996. How does the infidelity 1 − F fall with the shots?"
          steps={[
            { do: '1 − F: 0.032, 0.012, 0.004.', why: 'Subtract each fidelity from 1.' },
            { do: 'Each tenfold step in shots divides 1 − F by about 3.', why: '0.032 / 0.012 = 2.7 and 0.012 / 0.004 = 3.0.' },
            { do: 'A factor √10 = 3.2 per decade would be the shot-noise rate from the Probability for Quantum lesson.', why: 'Error bars shrink as 1/√N.' },
          ]}
          answer={<p>Infidelity falls roughly as 1/√N. Going from 99% to 99.9% would take about a hundred times the data, which is why careful experiments record millions of shots.</p>}
        />

        <Rail>
          <Takeaway>
            Homodyne detection at phase θ measures the shadow of W along θ.
            Many phases, many shots and maximum likelihood rebuild ρ. Too few
            phases can miss the feature that matters.
          </Takeaway>

          <Trap
            claim="More shots at one phase will eventually reveal the state."
            truth="Every shot at one phase samples the same shadow. The even cat stays at fidelity 0.191 from one phase however many shots are taken. New information needs new phases."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why can Fock |1⟩ be rebuilt well from 2 phases while the cat needs its 90° phase?"
          answer="|1⟩ looks the same from every direction, so any phase sees all of it. The cat's information sits in its fringes, which only the shadows near 90° show."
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
        lede="Seven claims, each next to the result or the figure that supports it."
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
            W holds the whole state, and its shadows are what homodyne
            detection measures. Gaussians are positive; number states and
            cats go negative. Q smooths, P sharpens. Tomography needs many
            phases and many shots.
          </Takeaway>

          <SelfCheck
            question="A reconstructed state shows W(0, 0) = −0.25. What can you conclude?"
            answer="The light is non-classical: no Gaussian state and no mixture of coherent states has a negative Wigner value. Check that the negativity is larger than its error bar before claiming it."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below draws W and Q for seven states with a loss control, and runs homodyne tomography with your choice of phases, shots and seed. Next in the course is <LessonLink id="quantum_photodetection" />, which builds the homodyne and heterodyne detectors this lesson assumed.</>}
        settled={[
          'Explain why a quantum state is a spread in phase space.',
          'Read W and get quadrature distributions from its shadows.',
          'Recognise vacuum, coherent, squeezed and thermal Gaussians.',
          'Say why a negative W means non-classical light.',
          'Predict how loss fades a cat\'s fringes.',
          'Relate W, Q and P, and the ½ step between their variances.',
          'Describe homodyne tomography and what limits its fidelity.',
        ]}
        deferred={[
          {
            k: 'The detectors',
            v: <>How a homodyne detector actually measures x<sub>θ</sub>, and how its efficiency adds loss to every reconstruction, is <LessonLink id="quantum_photodetection" />.</>,
          },
          {
            k: 'Using non-classical light',
            v: <>Why squeezed and entangled states beat the standard quantum limit is in <LessonLink id="quantum_limits" /> and <LessonLink id="entangled_probes" />.</>,
          },
          {
            k: 'Further reading',
            v: 'C. C. Gerry and P. L. Knight, Introductory Quantum Optics, the chapter on quantum distribution theory. W. P. Schleich, Quantum Optics in Phase Space. U. Leonhardt, Measuring the Quantum State of Light. A. I. Lvovsky and M. G. Raymer, Rev. Mod. Phys. 81, 299 (2009). D. T. Smithey et al., Phys. Rev. Lett. 70, 1244 (1993). A. I. Lvovsky, J. Opt. B 6, S556 (2004). A. I. Lvovsky et al., Phys. Rev. Lett. 87, 050402 (2001). S. Deléglise et al., Nature 455, 510 (2008). R. L. Hudson, Rep. Math. Phys. 6, 249 (1974).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
