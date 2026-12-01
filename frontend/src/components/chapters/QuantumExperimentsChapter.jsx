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
import ExFit from './figures/ExFit.jsx'
import ExThreshold from './figures/ExThreshold.jsx'
import ExStopping from './figures/ExStopping.jsx'
import ExFranckHertz from './figures/ExFranckHertz.jsx'
import ExBalmer from './figures/ExBalmer.jsx'
import ExCompton from './figures/ExCompton.jsx'
import ExTauc from './figures/ExTauc.jsx'
import ExVerdicts from './figures/ExVerdicts.jsx'
import './chapters.css'

/**
 * Experiments That Show Quantum Nature, the second lesson of QTM 06 Quantum
 * Technology Lab 1 (AICTE syllabus line: "Experiments that show quantum
 * nature: Franck-Hertz, photoelectric effect, Balmer lines, Compton
 * scattering, band gap").
 *
 * A virtual lab course: the chapter teaches each experiment and the lab
 * (QuantumExperimentsLab) runs it, with seeded readings, a fit and a
 * comparison with the accepted value. Follows Melissinos and Napolitano,
 * Experiments in Modern Physics, 2nd ed., and the original papers (Einstein
 * 1905, Millikan 1916, Franck and Hertz 1914, Compton 1923, Tauc 1966).
 *
 * Nine parts on four pages:
 *
 *  - 01 lab practice: readings, a least-squares line, standard errors, z.
 *  - 02 the photoelectric effect: a threshold, hf − φ.
 *  - 03 measuring h from the stopping voltage (Millikan).
 *  - 04 Franck-Hertz: mercury takes 4.886 eV at a time.
 *  - 05 the Balmer lines, a grating, the Rydberg constant.
 *  - 06 Compton scattering: light carries momentum.
 *  - 07 a band gap from an absorption edge (Tauc plot).
 *  - 08 what the five show together, and judging a result.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/lab/quantumExperiments.js; the chapter test
 * pins the worked examples and the seed 1 results against it.
 */

const FIGURES = ['fit', 'threshold', 'stopping', 'franckhertz', 'balmer', 'compton', 'tauc', 'verdicts']

const RECORD = [
  { k: 'Assumes', v: <>Standard deviations and Gaussian errors from <LessonLink id="statistics_and_noise" />, and for parts 04 and 05 the idea of discrete energy levels from <LessonLink id="one_dimensional_potentials" />.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'Five virtual benches and a knowledge check' },
]

const RECAP = [
  { claim: 'A line fitted to readings gives a slope and an intercept, each with a standard error from the scatter. A result is judged by z, its distance from the accepted value in standard errors.', rests: 'Four readings give slope 1.94 ± 0.09. About 68% of honest runs land within 1 standard error and 95% within 2 (Fig. 1).' },
  { claim: 'Light frees electrons only above a threshold frequency, and the fastest electron has hf − φ. Brightness changes how many electrons, not how fast.', rests: 'Caesium, φ = 2.14 eV: threshold 579 nm. The 404.7 nm line gives a stopping voltage of 0.924 V (Fig. 2).' },
  { claim: 'The stopping voltage rises in a straight line with frequency, with slope h/e for every metal.', rests: 'h/e = 4.136 × 10⁻¹⁵ V s. One run on caesium gives h = (6.66 ± 0.10) × 10⁻³⁴ J s (Fig. 3).' },
  { claim: 'Mercury atoms take energy from electrons only in lumps of 4.886 eV, and give it back as 253.7 nm light.', rests: 'The Franck-Hertz current drops every 4.886 V. One run gives 4.876 ± 0.007 eV (Fig. 4).' },
  { claim: 'Hydrogen emits sharp lines with 1/λ = R(1/4 − 1/n²), because its energy levels are −13.6 eV / n².', rests: 'Hα is 656.47 nm, at 23.20° on a 600 per mm grating. One run gives R = (1.0990 ± 0.0025) × 10⁷ per m (Fig. 5).' },
  { claim: 'X-rays scattered by electrons come out longer by (h/mₑc)(1 − cos θ): light carries momentum h/λ.', rests: 'h/mₑc = 2.426 pm. One run gives 2.373 ± 0.027 pm, 2.0 standard errors low (Fig. 6).' },
  { claim: 'A semiconductor absorbs only photons above its band gap. For a direct gap, (αE)² is a straight line that meets the axis at the gap.', rests: 'GaAs, 1.424 eV, an edge at 871 nm. One run gives 1.431 ± 0.007 eV (Fig. 7).' },
  { claim: 'Together the five show energy in quanta hf, atoms with discrete levels, and photons with momentum. A result 2 standard errors off happens about 1 run in 20 by chance alone.', rests: 'The five default runs sit at z = 0.3, −1.5, 0.9, −2.0 and 1.0 (Fig. 8).' },
]

export default function QuantumExperimentsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('experiments_showing_quantum', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="experiments_showing_quantum"
        title="Experiments That Show Quantum Nature"
        lede="Five bench experiments, done between 1902 and 1966, that classical physics could not explain. Each one gives a straight line, and each line gives a constant of nature. This lesson explains what each experiment shows, and the lab lets you take the readings, fit them and compare your result with the accepted value."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Fit a straight line to readings and give its slope with a standard error.</li>
            <li>Judge a result against the accepted value in standard errors.</li>
            <li>Explain the photoelectric threshold and measure Planck&apos;s constant from it.</li>
            <li>Read mercury&apos;s first excitation energy off a Franck-Hertz curve.</li>
            <li>Turn grating angles into Balmer wavelengths and the Rydberg constant.</li>
            <li>Predict the Compton shift at any angle and say what it shows.</li>
            <li>Find a band gap from an absorption edge with a Tauc plot.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-lab-practice') && (
      <Part
        id="part-lab-practice"
        index={1}
        eyebrow="Lab practice"
        title="From readings to a constant with an error bar"
        lede="All five experiments in this lesson end the same way: a table of readings, a straight line through them, and a constant read off the line."
      >
        <Split>
        <Prose>
          <p>
            A reading is one number you record at one setting of the
            apparatus. Every reading has noise: a small random error from
            the instrument and the conditions. Repeating the same setting
            gives slightly different readings.
          </p>
          <p>
            In each experiment here, theory says the readings y should lie
            on a straight line in some quantity x:
          </p>
          <MathText value="y = m\,x + b" display />
          <p>
            m is the slope and b the intercept, where the line crosses
            x = 0. The least-squares fit is the line that makes the sum of
            the squared vertical distances from the points to the line as
            small as possible. It has a closed form, so a calculator or a
            spreadsheet can do it.
          </p>
          <p>
            The fit also gives a standard error for m and for b. It comes
            from how far the points scatter about the line. It says how much
            the slope would change from one run to the next. More readings,
            or less noise, give a smaller standard error.
          </p>
          <p>
            To compare a result with an accepted value, divide the
            difference by the standard error. This number is z. About 68% of
            honest runs give |z| below 1 and about 95% give |z| below 2, the
            Gaussian rule from the <LessonLink id="statistics_and_noise" />{' '}
            lesson.
          </p>
        </Prose>

        <Figure
          id="fit"
          label="Fitting a line to noisy readings"
          caption="Readings (cyan dots) of the line y = 2x + 1 (grey), each with Gaussian noise σ, and the least-squares line (accent). With σ = 1, five readings give a slope of 1.83 ± 0.14, ten give 1.94 ± 0.10, and twenty give 1.97 ± 0.08. More readings make the error smaller, and the true slope 2 stays within about one standard error."
        >
          <ExFit />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A line through four readings"
          question="Four readings: x = 1, 2, 3, 4 and y = 2.1, 3.9, 6.2, 7.8. Find the slope and intercept with their standard errors."
          steps={[
            { do: 'Mean x = 2.5, mean y = 5.0.', why: 'The fitted line passes through the mean point.' },
            { do: 'm = Σ(x − 2.5)(y − 5.0) / Σ(x − 2.5)² = 9.7 / 5 = 1.94.', why: 'The least-squares slope.' },
            { do: 'b = 5.0 − 1.94 × 2.5 = 0.15.', why: 'Intercept from the mean point.' },
            { do: 'The residuals give s = 0.20, so SE(m) = s/√5 = 0.09 and SE(b) = 0.25.', why: 'Scatter about the line, n − 2 = 2 degrees of freedom.' },
          ]}
          answer={<p>m = 1.94 ± 0.09 and b = 0.15 ± 0.25. The intercept is consistent with 0: it is less than one standard error from it.</p>}
        />

        <Rail>
          <Takeaway>
            Fit y = mx + b by least squares. The scatter of the points sets
            the standard errors. A result is judged by z = (result −
            accepted) / standard error.
          </Takeaway>

          <Trap
            claim="A result that differs from the accepted value is wrong."
            truth="Every honest result differs a little. What matters is the difference in standard errors. |z| below 2 is normal; |z| above 3 points to a mistake or a systematic effect."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="You measure h = (6.66 ± 0.10) × 10⁻³⁴ J s. The accepted value is 6.626 × 10⁻³⁴. What is z, and is the result consistent?"
          answer="z = (6.66 − 6.626) / 0.10 = 0.3, well within one standard error. Consistent."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-photoelectric') && (
      <Part
        id="part-photoelectric"
        index={2}
        eyebrow="The photoelectric effect"
        title="Light frees electrons only above a threshold frequency"
        lede="Light shining on a metal can knock electrons out of it. How fast they come out depends on the colour of the light, not its brightness."
      >
        <Split>
        <Prose>
          <p>
            In a photocell, light falls on a metal plate, the cathode.
            Electrons that escape fly to a second plate and make a current.
            A reverse voltage on the second plate pushes them back. The
            smallest reverse voltage that stops every electron is the
            stopping voltage V<sub>s</sub>. The fastest electron has kinetic
            energy eV<sub>s</sub>.
          </p>
          <p>
            Classical physics treats light as a wave whose energy grows with
            its brightness. It predicts that brighter light gives faster
            electrons, and that any colour works if you wait long enough for
            the energy to build up.
          </p>
          <p>
            Experiments, notably Lenard&apos;s in 1902, found the opposite.
            Brighter light gives more electrons, not faster ones. Below a
            threshold frequency no electrons come out at all, however bright
            the light. Above it they come out at once.
          </p>
          <p>
            Einstein explained this in 1905. Light comes in quanta, now
            called photons, each with energy hf, where f is the frequency
            and h is Planck&apos;s constant. One photon gives all its energy
            to one electron. The electron must spend at least the work
            function φ to leave the metal, so the fastest electron has
          </p>
          <MathText value="eV_s = hf - \varphi" display />
          <p>
            If hf is below φ, no single photon can free an electron, and
            adding more photons does not help.
          </p>
        </Prose>

        <Figure
          id="threshold"
          label="Which lamp lines can free an electron"
          caption="One bar per line of a mercury lamp, its height the photon energy hf. The dashed line is the work function φ of the chosen cathode. Bars above it (accent) free electrons, with up to hf − φ of kinetic energy; bars below it (grey) free none. Caesium (2.14 eV) responds to all five lines; sodium (2.36 eV) to three; zinc (4.33 eV) to none, because its threshold is 286 nm, in the ultraviolet."
        >
          <ExThreshold />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The 404.7 nm line on caesium"
          question="Caesium has φ = 2.14 eV. Find its threshold wavelength, and the stopping voltage for the mercury line at 404.7 nm."
          steps={[
            { do: 'Threshold: λ = hc/φ = 1239.8 eV nm / 2.14 eV = 579 nm.', why: 'hf = φ at the threshold, and hc = 1239.8 eV nm.' },
            { do: 'hf = 1239.8 / 404.7 = 3.064 eV.', why: 'Photon energy of the line.' },
            { do: 'eVs = 3.064 − 2.14 = 0.924 eV, so Vs = 0.924 V.', why: 'Einstein\'s equation.' },
          ]}
          answer={<p>The threshold is 579 nm, and the 404.7 nm line needs 0.924 V to stop its fastest electrons. The 546.1 nm line, at 2.270 eV, needs only 0.130 V.</p>}
        />

        <Rail>
          <Takeaway>
            eV<sub>s</sub> = hf − φ. Below the threshold frequency φ/h no
            electron escapes. Brightness sets how many electrons, frequency
            sets how fast.
          </Takeaway>

          <Trap
            claim="Brighter light gives faster photoelectrons."
            truth="Brighter light means more photons, so more electrons, each with the same top speed. Only a higher frequency gives faster electrons."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A sodium cathode (φ = 2.36 eV) is lit by the 577.0 nm line (2.149 eV). You double the brightness. What happens?"
          answer="Nothing. Each photon still has 2.149 eV, below 2.36 eV, so none can free an electron. Doubling the number of photons does not change that."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-planck') && (
      <Part
        id="part-planck"
        index={3}
        eyebrow="Measuring h"
        title="The slope of the stopping voltage is Planck's constant over e"
        lede="Plot the stopping voltage against the frequency of the light: a straight line whose slope gives h."
      >
        <Split>
        <Prose>
          <p>
            Divide Einstein&apos;s equation by e:
          </p>
          <MathText value="V_s = \frac{h}{e}\,f - \frac{\varphi}{e}" display />
          <p>
            This is a straight line in f. Its slope is h/e, the same for
            every metal. Its intercept is −φ/e, which depends on the metal.
            The line crosses V<sub>s</sub> = 0 at the threshold frequency.
          </p>
          <p>
            A bench measurement uses a mercury lamp and filters that pick
            one line at a time: 365.0, 404.7, 435.8, 546.1 and 577.0 nm.
            For each line you find the stopping voltage, then fit a line to
            V<sub>s</sub> against f. Multiplying the slope by e gives h.
          </p>
          <p>
            Millikan, who doubted Einstein&apos;s photon picture, made this
            measurement with great care and published it in 1916. His value
            of h was within about 1% of today&apos;s. The line was straight,
            as Einstein predicted.
          </p>
          <p>
            In the lab the stopping voltages carry noise of 0.02 V. The run
            with seed 1 on caesium gives 1.276, 0.946, 0.704, 0.127 and
            0.035 V. Its fit gives h = (6.66 ± 0.10) × 10⁻³⁴ J s and
            φ = 2.14 ± 0.04 eV. The accepted h is 6.626 × 10⁻³⁴ J s, so
            z = 0.3.
          </p>
        </Prose>

        <Figure
          id="stopping"
          label="Stopping voltage against frequency"
          caption="Dashed grey: the ideal lines for caesium, potassium and sodium. They are parallel, because the slope h/e is the same for every metal; only the intercept, −φ/e, moves. Dots: one run (seed 1) on the chosen cathode, and the accent line fitted to them. Caesium uses all five lines and gives h = (6.66 ± 0.10) × 10⁻³⁴ J s; sodium has only three lines above threshold, so its error is about twice as large."
        >
          <ExStopping />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="h from two lines"
          question="On caesium, the 365.0 nm line (8.213 × 10¹⁴ Hz) has Vs = 1.257 V and the 546.1 nm line (5.490 × 10¹⁴ Hz) has Vs = 0.130 V. Find h."
          steps={[
            { do: 'Slope = (1.257 − 0.130) / (8.213 − 5.490) × 10¹⁴ = 1.126 / 2.723 × 10⁻¹⁴ = 4.136 × 10⁻¹⁵ V s.', why: 'Rise over run of the line Vs(f).' },
            { do: 'h = e × slope = 1.602 × 10⁻¹⁹ × 4.136 × 10⁻¹⁵ = 6.626 × 10⁻³⁴ J s.', why: 'The slope is h/e.' },
          ]}
          answer={<p>h = 6.626 × 10⁻³⁴ J s. With exact voltages two lines are enough; with real readings, fitting all five lines and quoting the standard error is better.</p>}
        />

        <Rail>
          <Takeaway>
            V<sub>s</sub> = (h/e) f − φ/e. Slope × e = h for every metal;
            the intercept gives φ.
          </Takeaway>

          <RealWorld title="The same constant everywhere">
            The h in the photoelectric line is the same h that sets the
            energy of a microwave photon in a superconducting qubit, hf, and
            the energy levels of every atom. Since 2019 its value is fixed
            exactly, 6.62607015 × 10⁻³⁴ J s, and defines the kilogram.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="You change the cathode from caesium to potassium. What happens to the slope and to the intercept of the Vs(f) line?"
          answer="The slope stays h/e. The intercept moves from −2.14 V to −2.29 V, because potassium's work function is larger, so the line shifts down and its threshold moves to a higher frequency."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-franck-hertz') && (
      <Part
        id="part-franck-hertz"
        index={4}
        eyebrow="Franck-Hertz"
        title="Atoms take energy only in fixed amounts"
        lede="Electrons fired through mercury vapour lose energy to the atoms in lumps of 4.886 eV, never less."
      >
        <Split>
        <Prose>
          <p>
            In a Franck-Hertz tube, electrons leave a hot cathode and are
            accelerated through mercury vapour by a voltage U. A small
            retarding voltage before the collector stops electrons that
            arrive with very little energy. The collector current I is
            recorded as U rises.
          </p>
          <p>
            Classically an electron colliding with a heavy atom bounces off
            and loses almost nothing, or it could lose any amount. The
            current should rise smoothly with U.
          </p>
          <p>
            Franck and Hertz found in 1914 that the current rises, then
            falls sharply, then rises again, with a fall about every 4.9 V.
            An electron that has gained 4.886 eV can give exactly that much
            to a mercury atom, raising it to its first excited level. It
            then has too little energy to pass the retarding voltage, and
            the current drops. With twice the voltage, an electron can do
            this twice on its way, and so on.
          </p>
          <p>
            The atom takes 4.886 eV and no other amount below that. It gives
            the energy back as a photon of wavelength hc / 4.886 eV =
            253.7 nm, in the ultraviolet, which the tube emits. The
            maxima are spaced by the excitation energy, so fitting maximum
            position against maximum number gives it as the slope. The whole
            curve is shifted by about 2 V, the contact potential between the
            electrodes, which a fit puts into the intercept.
          </p>
        </Prose>

        <Figure
          id="franckhertz"
          label="The Franck-Hertz curve for mercury"
          caption="Collector current against accelerating voltage. The grey curve is a phenomenological model: its shape is drawn to look like a real tube's, while its maxima sit exactly at U₀ + nE₁ (dashed lines), with U₀ = 2.0 V and E₁ = 4.886 eV. Choose Readings to see one sweep (seed 1, every 0.2 V) and the five maxima a reader finds in it, at 6.93, 11.77, 16.66, 21.52 and 26.44 V. Their fitted spacing is 4.876 ± 0.007 eV."
        >
          <ExFranckHertz />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The spacing and the light"
          question="An ideal tube has its first maxima at 6.886, 11.772 and 16.658 V. Find the excitation energy and the wavelength the atoms emit."
          steps={[
            { do: 'Spacing = 11.772 − 6.886 = 16.658 − 11.772 = 4.886 V.', why: 'Neighbouring maxima differ by one excitation.' },
            { do: 'E₁ = e × 4.886 V = 4.886 eV.', why: 'An electron crossing 4.886 V gains 4.886 eV.' },
            { do: 'λ = 1239.8 eV nm / 4.886 eV = 253.7 nm.', why: 'The atom returns the energy as one photon.' },
          ]}
          answer={<p>E₁ = 4.886 eV and the emitted line is 253.7 nm. The first maximum is not at 4.886 V but 2.0 V higher: the contact potential shifts the whole curve, and only the spacing measures E₁.</p>}
        />

        <Rail>
          <Takeaway>
            The current drops every E₁ = 4.886 eV of accelerating voltage,
            because a mercury atom accepts energy only in that amount. Fit
            maximum position against number: the slope is E₁.
          </Takeaway>

          <Trap
            claim="The first maximum is at 4.9 V."
            truth="It is near 6.9 V. The contact potential between the electrodes adds about 2 V to every maximum. Only the spacing between maxima gives the excitation energy."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A run finds the excitation energy 4.876 ± 0.007 eV. The accepted value is 4.886 eV. Is the run consistent with it?"
          answer="z = (4.876 − 4.886) / 0.007 = −1.5. Within two standard errors, so yes; runs this far off happen about one time in seven."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-balmer') && (
      <Part
        id="part-balmer"
        index={5}
        eyebrow="The Balmer lines"
        title="Hydrogen shines at a few sharp wavelengths"
        lede="A hydrogen lamp seen through a grating shows four bright visible lines, not a rainbow. Their wavelengths follow one formula."
      >
        <Split>
        <Prose>
          <p>
            A hot solid glows at every wavelength. A hydrogen discharge lamp
            emits only a few. In the visible they are Hα (red), Hβ
            (blue-green), Hγ and Hδ (violet). Balmer found the formula for
            their wavelengths in 1885. In Rydberg&apos;s form:
          </p>
          <MathText value="\frac{1}{\lambda} = R_H\left(\frac{1}{4} - \frac{1}{n^2}\right), \quad n = 3, 4, 5, 6" display />
          <p>
            R<sub>H</sub> = 1.09678 × 10⁷ per metre is the Rydberg constant
            for hydrogen. Classical physics had no explanation for sharp
            lines, and no way to compute R<sub>H</sub>.
          </p>
          <p>
            Quantum mechanics explains them with energy levels. Hydrogen&apos;s
            electron can have only the energies
            E<sub>n</sub> = −13.6 eV / n². A drop from level n to level 2
            gives one photon carrying the difference. The{' '}
            <LessonLink id="one_dimensional_potentials" /> lesson showed how
            a bound particle gets discrete levels; the hydrogen atom is the
            three-dimensional case.
          </p>
          <p>
            To measure a wavelength, send the light through a diffraction
            grating with d metres between its lines. Light of wavelength λ
            leaves in first order at the angle θ where
          </p>
          <MathText value="d \sin\theta = \lambda" display />
          <p>
            Measure θ for each line, compute λ, then fit 1/λ against
            (1/4 − 1/n²): the slope is R<sub>H</sub>.
          </p>
        </Prose>

        <Figure
          id="balmer"
          label="Hydrogen's levels and its Balmer lines"
          caption="Left: hydrogen's levels from n = 2 to 6, with the drop that makes the chosen line. Right: the spectrum from 350 to 700 nm. The four lines crowd together towards the series limit at 364.7 nm (dashed), where n becomes very large. Hα, from n = 3, is at 656.47 nm, a 1.889 eV photon, and leaves a 600 lines per mm grating at 23.20°. Wavelengths are in vacuum."
        >
          <ExBalmer />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Hα on a 600 per mm grating"
          question="A grating has 600 lines per mm. The Hα line is seen at θ = 23.20°. Find its wavelength, and check it against the Rydberg formula."
          steps={[
            { do: 'd = 1 mm / 600 = 1666.7 nm.', why: 'Spacing between grating lines.' },
            { do: 'λ = d sin θ = 1666.7 × sin 23.20° = 656.6 nm.', why: 'First order.' },
            { do: '1/λ = 1.09678 × 10⁷ × (1/4 − 1/9) = 1.5233 × 10⁶ per m, so λ = 656.47 nm.', why: 'Rydberg formula with n = 3.' },
          ]}
          answer={<p>The measured 656.6 nm agrees with 656.47 nm to within the 0.01° the angle was read to. In energy, 13.6 eV × (1/4 − 1/9) = 1.889 eV.</p>}
        />

        <Rail>
          <Takeaway>
            1/λ = R<sub>H</sub>(1/4 − 1/n²) from levels E<sub>n</sub> =
            −13.6 eV / n². A grating turns angles into wavelengths through
            d sin θ = λ.
          </Takeaway>

          <RealWorld title="A finer grating, a smaller error">
            With 1200 lines per mm the lines leave at about twice the angle,
            so the same 0.02° reading error is a smaller error in λ. One run
            with seed 1 gives R<sub>H</sub> = (1.0990 ± 0.0025) × 10⁷ per m
            on 600 lines per mm, and (1.0977 ± 0.0010) × 10⁷ on 1200.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Which drop makes Hβ, and what is its photon energy?"
          answer="n = 4 to n = 2. E = 13.6 eV × (1/4 − 1/16) = 2.55 eV, which is 486.3 nm."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-compton') && (
      <Part
        id="part-compton"
        index={6}
        eyebrow="Compton scattering"
        title="X-rays bounce off electrons like particles"
        lede="X-rays scattered by electrons come out with a longer wavelength, by an amount that depends only on the angle."
      >
        <Split>
        <Prose>
          <p>
            Compton sent molybdenum X-rays, wavelength 71.07 pm, through a
            block of graphite in 1923 and measured the wavelength of the
            X-rays scattered at angle θ with a crystal spectrometer.
          </p>
          <p>
            In the classical picture an electron shaken by a wave
            re-radiates at the same frequency, so the scattered wavelength
            should not change. Compton found a second, longer wavelength,
            shifted by
          </p>
          <MathText value="\lambda' - \lambda = \frac{h}{m_e c}\,(1 - \cos\theta)" display />
          <p>
            This is exactly what a collision between two particles gives,
            if the photon carries energy hc/λ and momentum h/λ and both are
            conserved. The electron recoils and takes some of the
            photon&apos;s energy, so the photon comes out with less energy
            and a longer wavelength.
          </p>
          <p>
            h/m<sub>e</sub>c = 2.426 pm is the Compton wavelength of the
            electron. The shift is 0 at θ = 0, one Compton wavelength at
            90° and two at 180°. Fitting the measured shift against
            (1 − cos θ) gives h/m<sub>e</sub>c as the slope, and so h.
          </p>
        </Prose>

        <Figure
          id="compton"
          label="The Compton shift against angle"
          caption="The shift (h/mₑc)(1 − cos θ). It does not depend on the X-ray wavelength or on the material, only on the angle. Drag θ: at 90° the 71.07 pm X-rays come out 2.426 pm longer, at 73.50 pm, and the photon has given 0.58 keV of its 17.45 keV to the electron. At 180° the shift is largest, 4.853 pm."
        >
          <ExCompton />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Scattering at 90°"
          question="71.07 pm X-rays scatter at 90°. Find the scattered wavelength and the energy given to the electron."
          steps={[
            { do: 'Shift = 2.426 × (1 − cos 90°) = 2.426 pm.', why: 'cos 90° = 0.' },
            { do: 'λ\' = 71.07 + 2.43 = 73.50 pm.', why: 'Scattered wavelength.' },
            { do: 'E = 1239.8 eV nm / λ: 17.45 keV before, 16.87 keV after.', why: 'Photon energy hc/λ.' },
            { do: 'The electron gets 17.45 − 16.87 = 0.58 keV.', why: 'Energy is conserved.' },
          ]}
          answer={<p>The X-rays come out at 73.50 pm and the electron recoils with 0.58 keV. Visible light, with λ near 500 nm, would change by the same 2.4 pm, a fraction too small to see; that is why the effect needs X-rays.</p>}
        />

        <Rail>
          <Takeaway>
            λ&apos; − λ = (h/m<sub>e</sub>c)(1 − cos θ), with h/m<sub>e</sub>c
            = 2.426 pm. Photons carry momentum h/λ.
          </Takeaway>

          <Trap
            claim="A result 2 standard errors from the accepted value proves the experiment is wrong."
            truth="One run with seed 1 gives 2.373 ± 0.027 pm, z = −2.0. Chance alone gives |z| of 2 or more about 1 run in 20. Repeat the run before suspecting a mistake: seed 3 gives 2.402 ± 0.035 pm, z = −0.7."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="At what angle is the Compton shift half its largest value?"
          answer="The largest shift is 2h/mₑc at 180°. Half of it, h/mₑc, needs 1 − cos θ = 1, so θ = 90°."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-band-gap') && (
      <Part
        id="part-band-gap"
        index={7}
        eyebrow="Band gap"
        title="A semiconductor absorbs only photons above its gap"
        lede="A semiconductor is transparent to light below a certain photon energy and absorbs light above it. That energy is the band gap."
      >
        <Split>
        <Prose>
          <p>
            In a solid the allowed electron energies form bands. In a
            semiconductor, a filled band and an empty band are separated by
            a band gap E<sub>g</sub> with no allowed energies. A photon can
            lift an electron across the gap only if hf ≥ E<sub>g</sub>. The
            {' '}<LessonLink id="band_theory" /> lesson in the Quantum Materials course explains
            where the bands come from.
          </p>
          <p>
            So a semiconductor wafer is transparent below the gap and
            absorbs above it. The absorption coefficient α is how strongly
            light is absorbed per unit length, found from how much light a
            wafer transmits. Near the edge of a direct-gap semiconductor
            such as GaAs, theory gives
          </p>
          <MathText value="(\alpha E)^2 = B\,(E - E_g)" display />
          <p>
            where E is the photon energy and B is a constant of the
            material. Plotting (αE)² against E gives a straight line above
            the gap, a Tauc plot. Extend the line down to the energy axis:
            it meets the axis at E<sub>g</sub>.
          </p>
          <p>
            The bench measures α from 1.20 to 1.80 eV in steps of 0.02 eV.
            The fit uses the readings where (αE)² is at least a tenth of its
            largest value, the straight part above the edge. For GaAs, seed
            1 gives E<sub>g</sub> = 1.431 ± 0.007 eV from 17 readings,
            against 1.424 eV accepted.
          </p>
        </Prose>

        <Figure
          id="tauc"
          label="A Tauc plot finds the band gap"
          caption="One run of absorption readings for the chosen semiconductor, plotted as (αE)² against photon energy. Below the gap the readings sit near zero; above it they rise along a straight line. The accent line is fitted to the straight part and extended to the axis; the triangle is where it lands, the fitted gap. The short black tick is the accepted gap. GaAs gives 1.431 ± 0.007 eV against 1.424 eV."
        >
          <ExTauc />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The gap from two points on the line"
          question="On a GaAs Tauc plot, (αE)² is 1.125 at E = 1.474 eV and 2.250 at E = 1.524 eV. Find the gap and the wavelength of the absorption edge."
          steps={[
            { do: 'Slope = (2.250 − 1.125) / (1.524 − 1.474) = 22.5 per eV.', why: 'The line is straight above the gap.' },
            { do: 'Eg = 1.474 − 1.125 / 22.5 = 1.424 eV.', why: 'Go down the line to (αE)² = 0.' },
            { do: 'λ = 1239.8 / 1.424 = 870.7 nm.', why: 'The photon with exactly the gap energy.' },
          ]}
          answer={<p>E<sub>g</sub> = 1.424 eV, an edge at 871 nm in the near infrared. GaAs is transparent to longer wavelengths, and infrared GaAs light-emitting diodes emit close to this wavelength.</p>}
        />

        <Rail>
          <Takeaway>
            A photon is absorbed only if hf ≥ E<sub>g</sub>. For a direct
            gap, (αE)² is a line in E that meets the axis at E<sub>g</sub>.
          </Takeaway>

          <RealWorld title="Gaps in quantum hardware">
            The gap decides which light a material detects or emits. Silicon
            detectors stop near 1,100 nm and InGaAs ones reach 1,550 nm, as
            the <LessonLink id="classical_sensing_and_noise" /> lesson
            showed. Quantum dots grown in GaAs and the colour centres in
            diamond have their levels inside the host&apos;s gap, which is
            why they can hold sharp, isolated levels.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Will red light at 700 nm pass through a thin GaAs wafer?"
          answer="No. 700 nm photons carry 1239.8 / 700 = 1.77 eV, above the 1.424 eV gap, so they are absorbed. Only light beyond about 871 nm passes."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-together') && (
      <Part
        id="part-together"
        index={8}
        eyebrow="What they show"
        title="Five results, and how to judge each one"
        lede="Together the five experiments establish three facts, and each run is a lesson in comparing a measurement with what is known."
      >
        <Split>
        <Prose>
          <p>
            The photoelectric effect shows that light delivers energy in
            quanta of hf. Franck-Hertz and the Balmer lines show that atoms
            have discrete energy levels, and that light is emitted as one
            photon per jump between them. Compton scattering shows that a
            photon also carries momentum h/λ. The band gap shows the same
            rule in a solid: a photon is absorbed only if it has enough
            energy to make an allowed jump.
          </p>
          <p>
            Each bench also gives a number to compare with the accepted
            value. The five default runs in the lab (seed 1) sit at z =
            0.3, −1.5, 0.9, −2.0 and 1.0. All are within about two standard
            errors. That is what honest noise looks like: most results
            within one standard error, and now and then one near two.
          </p>
          <p>
            A standard error from a fit covers random scatter only. A
            systematic error shifts every reading the same way: a
            misaligned spectrometer zero, a voltmeter that reads 1% high, a
            contact potential that was not fitted. More readings do not
            reduce it. If a result keeps landing at |z| of 3 or more over
            repeated runs, look for a systematic error before doubting the
            physics.
          </p>
        </Prose>

        <Figure
          id="verdicts"
          label="Five results against their accepted values"
          caption="Each dot is one bench's default run (seed 1), placed at z, its distance from the accepted value in standard errors. The dark band is |z| up to 1, where about 68% of honest runs fall; the light band is |z| up to 2, about 95%. Here three runs fall inside one standard error. Franck-Hertz, at −1.5, is inside two, and Compton, at −2.0, sits on the edge of the light band."
        >
          <ExVerdicts />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Judging the Compton run"
          question="A Compton run gives 2.373 ± 0.027 pm against 2.426 pm accepted. What do you conclude, and what do you do next?"
          steps={[
            { do: 'z = (2.373 − 2.426) / 0.027 = −2.0.', why: 'Difference in standard errors.' },
            { do: 'Chance gives |z| ≥ 2 about 1 run in 20.', why: 'The two Gaussian tails beyond 2σ.' },
            { do: 'Take a new run: seed 3 gives 2.402 ± 0.035 pm, z = −0.7.', why: 'A random error changes from run to run.' },
          ]}
          answer={<p>The first run was unlucky, not wrong. Had every run come out low by two standard errors, the cause would be a systematic error to find, such as the spectrometer&apos;s angle zero.</p>}
        />

        <Rail>
          <Takeaway>
            Light comes in quanta hf with momentum h/λ, and atoms and solids
            have discrete allowed energies. Judge each result by z, and
            check repeated large z for a systematic error.
          </Takeaway>

          <Trap
            claim="Taking more readings removes every error."
            truth="More readings shrink the random error as one over √N. A systematic error, such as a meter that reads 1% high, stays the same however many readings you take."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Five runs of the same bench give z = 2.6, 3.1, 2.8, 2.9 and 3.3. Is this bad luck?"
          answer="No. Bad luck would scatter around 0. All five on the same side, near 3, point to a systematic error that shifts every run."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={9}
        eyebrow="The chapter on one page"
        title="What the chapter showed, and what each claim rests on"
        lede="Eight claims, each next to the experiment or figure that supports it."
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
            Five straight lines, five constants: h from the photoelectric
            effect, 4.886 eV from Franck-Hertz, R<sub>H</sub> from the Balmer
            lines, h/m<sub>e</sub>c from Compton scattering and E<sub>g</sub>{' '}
            from an absorption edge.
          </Takeaway>

          <SelfCheck
            question="Which of the five experiments shows that a photon carries momentum?"
            answer="Compton scattering. The shift (h/mₑc)(1 − cos θ) is what conserving both energy and momentum gives for a photon with momentum h/λ hitting an electron."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has five benches: set the apparatus, take the readings, copy them as CSV for your lab record, and compare the fitted constant with the accepted value. Next in the course is <LessonLink id="optical_bench" />, where the light itself is split, polarised and made to interfere.</>}
        settled={[
          'Fit a line and quote its slope with a standard error.',
          'Judge a result by z against the accepted value.',
          'Measure h from the photoelectric effect.',
          'Read an excitation energy off a Franck-Hertz curve.',
          'Find the Rydberg constant from grating angles.',
          'Predict and use the Compton shift.',
          'Find a band gap from a Tauc plot.',
        ]}
        deferred={[
          {
            k: 'Where the levels come from',
            v: <>Discrete levels follow from the Schrödinger equation; the <LessonLink id="postulates_and_dirac" /> and <LessonLink id="one_dimensional_potentials" /> lessons start that story. Band theory in solids is taught in the Quantum Materials course, starting with <LessonLink id="band_theory" />.</>,
          },
          {
            k: 'Single photons',
            v: <>These experiments show light arriving in quanta, but they use bright light. Detecting light one photon at a time, and telling single photons from classical light, is the subject of <LessonLink id="states_of_light" /> and <LessonLink id="quantum_photodetection" />.</>,
          },
          {
            k: 'Further reading',
            v: 'A. C. Melissinos and J. Napolitano, Experiments in Modern Physics, 2nd ed., the chapters on the photoelectric effect, the Franck-Hertz experiment, atomic spectra, Compton scattering and semiconductors. A. Einstein, Annalen der Physik 17, 132 (1905). R. A. Millikan, Physical Review 7, 355 (1916). J. Franck and G. Hertz, Verhandlungen der Deutschen Physikalischen Gesellschaft 16, 457 (1914). A. H. Compton, Physical Review 21, 483 (1923). J. Tauc, R. Grigorovici and A. Vancu, physica status solidi 15, 627 (1966).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
