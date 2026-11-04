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
import GrVacuum from './figures/GrVacuum.jsx'
import GrFlux from './figures/GrFlux.jsx'
import GrRheed from './figures/GrRheed.jsx'
import GrStrain from './figures/GrStrain.jsx'
import GrCvd from './figures/GrCvd.jsx'
import GrMethods from './figures/GrMethods.jsx'
import GrScheil from './figures/GrScheil.jsx'
import GrIsotope from './figures/GrIsotope.jsx'
import './chapters.css'

/**
 * Growing Quantum Materials, the last lesson of QTM 09 Introduction to
 * Quantum Materials (AICTE: MBE, CVD and MOVPE, pulsed laser deposition,
 * crystal growth).
 *
 * Follows Ohring, Materials Science of Thin Films (kinetic theory and
 * vacuum, evaporation, CVD, epitaxy), Herman and Sitter, Molecular Beam
 * Epitaxy (effusion cells, RHEED), Matthews and Blakeslee (1974) for the
 * critical thickness, Grove's two-resistance CVD model, and Marder,
 * Condensed Matter Physics.
 *
 *  - 01 why growth decides a device.
 *  - 02 vacuum: mean free path and monolayer time.
 *  - 03 MBE: effusion cells and growth rate.
 *  - 04 RHEED oscillations and growth modes.
 *  - 05 mismatch, critical thickness and self-assembled dots.
 *  - 06 CVD: reaction and transport limits; graphene on copper.
 *  - 07 MOVPE and pulsed laser deposition.
 *  - 08 bulk crystals: Czochralski and Scheil, float zone, Bridgman.
 *  - 09 defects, coherence and isotopically purified silicon.
 *  - 10 the chapter on one page.
 *
 * Every number comes from lib/materials/growth.js; the chapter test pins them.
 */

const FIGURES = ['vacuum', 'flux', 'rheed', 'strain', 'cvd', 'methods', 'scheil', 'isotope']

const RECORD = [
  { k: 'Assumes', v: <>Bands, gaps and doping from <LessonLink id="band_theory" />, the superconducting films of <LessonLink id="superconductivity" />, graphene and TMDs from <LessonLink id="two_dimensional_materials" />, and topological insulators from <LessonLink id="topological_matter" />. The kinetic theory of a gas is built here from the start.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Nine worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A quantum device is only as good as the crystal it is grown in: its layer thicknesses, interfaces, impurities and defects.', rests: 'One micrometre of GaAs is 3,538 monolayers, each 0.283 nm, and a quantum well is a few of them.' },
  { claim: 'A clean surface needs ultra-high vacuum, because at 10⁻⁴ Pa a monolayer of gas lands in seconds.', rests: 'Nitrogen at 300 K: 3.48 s at 10⁻⁴ Pa, 9.66 h at 10⁻⁸ Pa; the mean free path is 681 km at 10⁻⁸ Pa (Fig. 1).' },
  { claim: 'In MBE the growth rate is set by the group III flux from an effusion cell, which follows the vapour pressure.', rests: 'Gallium at 1200 K: 0.109 Pa, 2.49 × 10¹⁸ atoms per m² per s, 0.397 ML/s, 0.404 µm/h; the rate roughly triples per 50 K (Fig. 2).' },
  { claim: 'RHEED intensity oscillates once per monolayer in layer by layer growth, so it counts layers as they grow.', rests: 'Period 2.52 s at 1200 K; random deposition decays as e to the −4D with no oscillation (Fig. 3).' },
  { claim: 'A mismatched layer stays strained and perfect only up to a critical thickness; past it, dislocations form or islands grow.', rests: 'In₀.₂Ga₀.₈As on GaAs: 1.43% and 34.1 nm. InAs: 7.16%, islands at about 1.7 monolayers (Fig. 4).' },
  { claim: 'CVD is reaction limited when cold and transport limited when hot, and the two regimes need different kinds of control.', rests: 'At 800 K, 1.27 nm/min and 2.69% per kelvin; at 1200 K, 94.8 nm/min and 0.0630% per kelvin (Fig. 5).' },
  { claim: 'MBE works with a beam, CVD and MOVPE with a flowing gas, and PLD can do either; each suits different materials.', rests: 'The mean free path equals a 0.2 m throw at 0.034 Pa; a KrF photon carries 5.00 eV (Fig. 6).' },
  { claim: 'A dopant the crystal rejects piles up in the melt, so a Czochralski boule is richer at its tail.', rests: 'Scheil at 90% solidified: boron 1.58 times its seed end, phosphorus 4.47 times (Fig. 7).' },
  { claim: 'Defects and nuclear spins cost coherence, and isotopic purification removes the spins.', rests: 'About 4,680 ²⁹Si nuclei under a natural silicon dot, 80 at 800 ppm; T2* gains 7.65 times (Fig. 8).' },
]

export default function MaterialGrowthChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('material_growth', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="material_growth"
        title="Growing Quantum Materials"
        lede="Every material in this course had to be made before it could be measured: a quantum well a few atoms thick, an aluminium film for a Josephson junction, a sheet of graphene, a topological insulator film, a silicon crystal clean enough to hold one electron spin. This lesson shows how they are made. It starts with vacuum, then builds films one atomic layer at a time with molecular beams, grows them from gases and from laser plumes, and ends with bulk crystals and the purest silicon there is."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Compute the mean free path and the monolayer time of a gas, and say why epitaxy needs ultra-high vacuum.</li>
            <li>Get an MBE growth rate from a cell temperature, and read a growth rate off RHEED oscillations.</li>
            <li>Name the three growth modes and say which one makes self-assembled quantum dots.</li>
            <li>Compute a lattice mismatch and estimate a critical thickness.</li>
            <li>Tell a reaction-limited CVD process from a transport-limited one, and say how each is controlled.</li>
            <li>Choose between MBE, CVD, MOVPE and pulsed laser deposition for a given material.</li>
            <li>Predict how a dopant spreads along a Czochralski crystal from its segregation coefficient.</li>
            <li>Explain how defects and nuclear spins cost coherence, and what isotopic purification buys.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-why') && (
      <Part
        id="part-why"
        index={1}
        eyebrow="Why growth matters"
        title="The device is decided when the crystal is grown"
        lede="The earlier lessons of this course described ideal materials. A real device inherits every flaw of the crystal it is made from."
      >
        <Split>
        <Prose>
          <p>
            <b>Growth</b> means building a solid atom by atom, either as a
            thin film on a <b>substrate</b> (a wafer that serves as the
            base) or as a large single crystal. When a film copies the
            crystal structure of its substrate, the growth is called
            <b> epitaxy</b>, from the Greek for &quot;arranged on top&quot;.
          </p>
          <p>
            Each material in this course asks something different of its
            growth. A quantum well from <LessonLink id="band_theory" /> needs
            layers whose thickness is controlled to one atomic layer, because
            a well one layer wider has a different energy. A transmon from{' '}
            <LessonLink id="superconductivity" /> needs aluminium films and
            an oxide barrier about a nanometre thick. Graphene and TMDs from{' '}
            <LessonLink id="two_dimensional_materials" /> need sheets one
            atom or one molecule thick over large areas. The films of{' '}
            <LessonLink id="topological_matter" /> need few enough defects
            that the bulk really is insulating.
          </p>
          <p>
            Four things decide whether a grown material is good enough:
            <b> thickness control</b>, <b>interface sharpness</b> (how
            abruptly one material gives way to the next), <b>purity</b>
            (how few foreign atoms are built in), and <b>crystal
            perfection</b> (how few defects). The rest of the lesson is about
            how each method delivers them.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Thickness, sharp interfaces, purity and perfection are set when
            the material is grown. Nothing done later can add them back.
          </Takeaway>

          <RealWorld title="One layer matters">
            A GaAs monolayer is 0.283 nm thick. The energy of a narrow
            quantum well changes noticeably when its width changes by one
            monolayer, which shows up as separate lines in its light
            emission. Growers use those lines to check that a well is flat.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="How many layers make a micrometre"
          question="GaAs has a cubic lattice constant a = 0.56533 nm, and along the (001) direction one monolayer (one gallium layer and one arsenic layer) is a/2 thick. How many monolayers make 1 µm, and how many gallium atoms are in one monolayer per square metre?"
          steps={[
            { do: 'One monolayer is a/2 = 0.283 nm thick.', why: 'Two atomic planes, gallium then arsenic, repeat every a/2 along (001).' },
            { do: '1 µm / 0.283 nm = 3,538 monolayers.', why: 'A micrometre of film is several thousand atomic layers.' },
            { do: 'The (001) face holds 2 gallium atoms per a² = 2/(0.56533 nm)² = 6.26 × 10¹⁸ per m².', why: 'Count the atoms of one plane over the area of one face of the cubic cell.' },
          ]}
          answer={<p>3,538 monolayers, each with 6.26 × 10¹⁸ gallium atoms per square metre. Counting atoms per square metre lets us turn a flux of atoms into a growth rate on the next pages.</p>}
        />

        <SelfCheck
          question="A quantum well is designed to be 10 nm wide. About how many GaAs monolayers is that?"
          answer="About 35: 10 nm divided by 0.283 nm per monolayer is 35.4. A grower aims for a whole number, so the well is 35 or 36 monolayers."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-vacuum') && (
      <Part
        id="part-vacuum"
        index={2}
        eyebrow="Vacuum"
        title="How far a molecule flies, and how long a surface stays clean"
        lede="Two numbers from the kinetic theory of gases explain why epitaxy happens in ultra-high vacuum."
      >
        <Split>
        <Prose>
          <p>
            A gas is molecules moving at random and colliding. The
            <b> mean free path</b> λ is the average distance a molecule
            travels between collisions. For molecules of diameter d at
            pressure p and temperature T,
          </p>
          <MathText value="\lambda = \frac{k_B T}{\sqrt{2}\,\pi d^2 p}." display />
          <p>
            The second number is the <b>impingement flux</b> Φ, the number of
            molecules striking each square metre of a surface per second. For
            molecules of mass m (the Hertz-Knudsen result) it is
          </p>
          <MathText value="\Phi = \frac{p}{\sqrt{2\pi m k_B T}}." display />
          <p>
            A surface has about 10¹⁹ sites per square metre. If every molecule
            that hits sticks, the surface is covered in the
            <b> monolayer time</b> τ = 10¹⁹/Φ. Both λ and τ are proportional to
            1/p, so they are parallel lines on the log axes of Fig. 1.
          </p>
          <p>
            Two conditions follow. To travel as a <b>beam</b>, atoms must
            cross the chamber without colliding: λ must beat the 0.2 m from
            source to substrate, which needs a pressure below 0.034 Pa. To grow
            a <b>clean</b> film, the background gas must deliver far less
            than a monolayer during the time one layer of film grows. That
            second condition is much stricter, and it is what demands
            ultra-high vacuum (UHV), 10⁻⁸ Pa or below.
          </p>
        </Prose>

        <Figure
          id="vacuum"
          label="The pressure ladder"
          caption="Mean free path λ (solid, in metres) and monolayer time τ (dotted, in seconds) of nitrogen at 300 K against pressure, which falls to the right as a chamber pumps down. The dashed line is a 0.2 m throw. At atmosphere λ is 68.1 nm and a surface is covered in 3.48 ns. At 10⁻⁴ Pa λ is 68.1 m, so a beam is possible, but a monolayer of gas still lands in 3.48 s. At 10⁻⁸ Pa it takes 9.66 h."
        >
          <GrVacuum />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Monolayer time in high and ultra-high vacuum"
          question="Nitrogen has mass 28.0 u. Find the monolayer time at 300 K and 10⁻⁴ Pa, then at 10⁻⁸ Pa, assuming every molecule sticks."
          steps={[
            { do: 'm = 28.0134 × 1.661 × 10⁻²⁷ kg = 4.65 × 10⁻²⁶ kg, and √(2πmkT) = 3.48 × 10⁻²³ in SI units.', why: 'The Hertz-Knudsen denominator.' },
            { do: 'At 10⁻⁴ Pa, Φ = 2.87 × 10¹⁸ per m² per s, so τ = 10¹⁹/Φ = 3.48 s.', why: 'Divide the sites by the arrival rate.' },
            { do: 'At 10⁻⁸ Pa, Φ is 10,000 times smaller: τ = 34,800 s = 9.66 h.', why: 'τ is proportional to 1/p.' },
          ]}
          answer={<p>3.48 s at 10⁻⁴ Pa and 9.66 h at 10⁻⁸ Pa. For the MBE film of the next part, growing a layer every 2.5 s, the gas at 10⁻⁴ Pa would arrive faster than the film atoms; at 10⁻⁸ Pa ten thousand times slower.</p>}
        />

        <Rail>
          <Takeaway>
            λ and τ both scale as 1/p. A beam needs λ longer than the
            chamber; a clean film needs τ far longer than the time to grow a
            layer, which takes ultra-high vacuum.
          </Takeaway>

          <Trap
            claim="Once the mean free path is longer than the chamber, the vacuum is good enough."
            truth="That makes a beam possible, but at 10⁻⁴ Pa the walls and the substrate are still hit by a monolayer of gas every few seconds. Purity needs a thousand to ten thousand times lower pressure."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Older papers quote pressures in torr (1 torr = 133.3 Pa). What is the monolayer time of nitrogen at 10⁻⁶ torr?"
          answer="10⁻⁶ torr is 1.33 × 10⁻⁴ Pa, so τ = 3.48 s / 1.33 = 2.61 s. That is the origin of the rule of thumb that 10⁻⁶ torr covers a surface in about a second."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-mbe') && (
      <Part
        id="part-mbe"
        index={3}
        eyebrow="Molecular beams"
        title="Molecular beam epitaxy: a furnace aimed at a wafer"
        lede="In MBE, heated cells send beams of atoms across an ultra-high vacuum chamber onto a hot substrate, where they arrange themselves into a crystal."
      >
        <Split>
        <Prose>
          <p>
            An <b>effusion cell</b> (also called a Knudsen cell) is a
            crucible of pure element, such as gallium, heated until its
            vapour pressure p(T) is small but not negligible. Atoms leave
            through the opening at the Hertz-Knudsen rate Φ, and spread out
            as they fly. On the axis, at distance L from an opening of
            radius r, the flux is reduced by the factor r²/L².
          </p>
          <p>
            The <b>vapour pressure</b> rises steeply with temperature,
            following the Clausius-Clapeyron law p ∝ exp(−ΔH/kT), where ΔH
            is the energy to remove one atom from the liquid. Fitting two
            handbook points for gallium (1 Pa at 1310 K and 10 Pa at 1448 K)
            gives ΔH = 2.73 eV. That is why the growth rate in Fig. 2 roughly
            triples for every 50 K.
          </p>
          <p>
            To grow GaAs, the arsenic beam is kept several times larger than
            the gallium beam. Arsenic that finds no gallium to bond to leaves
            the hot surface again, while every gallium atom stays. So the
            <b> growth rate is set by the gallium flux</b>: one monolayer for
            every 6.26 × 10¹⁸ gallium atoms per square metre.
          </p>
          <p>
            Shutters in front of each cell open and close in a fraction of a
            second, much less than the time to grow one layer. That is how
            MBE switches from GaAs to AlAs at a sharp interface.
          </p>
        </Prose>

        <Figure
          id="flux"
          label="A gallium cell sets the growth rate"
          caption="GaAs growth rate in monolayers per second against the gallium cell temperature, for a 1 cm radius opening 0.2 m from the substrate. The axis is logarithmic, so steady growth of the vapour pressure is a near straight line. At 1200 K the rate is 0.397 ML/s, 0.404 µm/h. Raising the cell from 1150 to 1200 K multiplies the rate by 3.08; from 1200 to 1250 K, by 2.81."
        >
          <GrFlux />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="From cell temperature to growth rate"
          question="A gallium cell at 1200 K has a 1 cm radius opening 0.2 m from the substrate. Find the flux at the substrate and the GaAs growth rate."
          steps={[
            { do: 'p(1200 K) = 1 Pa × exp(−31,650 K × (1/1200 − 1/1310)) = 0.109 Pa.', why: 'The Clausius-Clapeyron fit, with ΔH/k = 31,650 K.' },
            { do: 'At the opening, Φ = p/√(2πmkT) = 9.95 × 10²⁰ per m² per s, with m = 69.7 u.', why: 'Hertz-Knudsen for gallium at the cell temperature.' },
            { do: 'At the substrate, J = Φ r²/L² = 9.95 × 10²⁰ × 0.0025 = 2.49 × 10¹⁸ per m² per s.', why: 'The beam spreads over the distance L.' },
            { do: 'Rate = 2.49 × 10¹⁸ / 6.26 × 10¹⁸ = 0.397 ML/s, or 0.404 µm/h.', why: 'Each monolayer needs 6.26 × 10¹⁸ gallium atoms per m².' },
          ]}
          answer={<p>0.397 monolayers a second, about 0.4 µm an hour. MBE is slow on purpose: a layer every 2.5 s leaves time to switch shutters between single layers.</p>}
        />

        <Rail>
          <Takeaway>
            In MBE the group III cell sets the rate. The vapour pressure
            grows as exp(−ΔH/kT), so a 50 K change roughly triples the rate.
          </Takeaway>

          <RealWorld title="Background gas versus beam">
            At 10⁻⁸ Pa nitrogen arrives at 2.87 × 10¹⁴ per m² per s, against
            2.49 × 10¹⁸ gallium atoms: at most 1.16 × 10⁻⁴ of a gas molecule
            per gallium atom, if every molecule stuck. At 10⁻⁴ Pa the gas
            would outnumber the gallium, 1.16 to 1.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="You need to double the growth rate from 0.397 ML/s. Should you raise the gallium cell by about 10 K, 30 K or 100 K?"
          answer="About 30 K. A 50 K rise multiplies the rate by about 2.8, so doubling takes a little more than half of that. 100 K would multiply it by 7.31."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-rheed') && (
      <Part
        id="part-rheed"
        index={4}
        eyebrow="Counting layers"
        title="RHEED oscillations, and the three ways a film can grow"
        lede="A glancing electron beam watches the surface during growth. In the best case its reflection rises and falls once for every layer grown."
      >
        <Split>
        <Prose>
          <p>
            <b>RHEED</b> (reflection high-energy electron diffraction) aims
            electrons of about 15 keV at the surface at a glancing angle of a
            degree or two. Their wavelength is 0.00994 nm, much smaller than
            the atom spacing, and at that angle they see only the top layer or
            two. The diffraction pattern on a phosphor screen shows the
            surface crystal structure.
          </p>
          <p>
            The brightness of the mirror-like <b>specular spot</b> measures
            how flat the surface is. Take the simplest model: electrons
            reflected from a completed layer and from islands one layer
            higher cancel each other (the out-of-phase condition). If the top
            layer has fractional coverage θ, the intensity is (1 − 2θ)². It
            is brightest on a flat surface (θ = 0 or 1) and dark at half
            coverage.
          </p>
          <p>
            <b>Growth modes.</b> In <b>layer by layer</b> growth
            (Frank-van der Merwe) atoms move across the surface until they
            join the edge of an island in the top layer, so each layer
            finishes before the next begins and the intensity oscillates once
            per monolayer. In <b>island</b> growth (Volmer-Weber) the film
            atoms prefer each other to the substrate and form 3D clumps. In
            <b> Stranski-Krastanov</b> growth the film first wets the surface
            layer by layer, then breaks into islands once strain builds up.
          </p>
          <p>
            If atoms could not move at all and stayed where they landed, the
            surface would roughen at once. The heights of the columns would
            follow a Poisson distribution, and after D monolayers the
            intensity would fall as e to the −4D, with no oscillation.
          </p>
        </Prose>

        <Figure
          id="rheed"
          label="RHEED counts monolayers"
          caption="The specular RHEED intensity over 12 s, in the kinematic model. Layer by layer, it peaks every time a layer completes: a period of 2.52 s at a 1200 K gallium cell, 7.76 s at 1150 K and 0.894 s at 1250 K. With random deposition it falls to 0.0183 of its start after one monolayer and never recovers. Real oscillations also fade slowly as the surface roughens."
        >
          <GrRheed />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Calibrating a cell with RHEED"
          question="You open the gallium shutter and count 10 RHEED oscillations in 25.2 s. What is the growth rate, and how long will a 10 nm well take?"
          steps={[
            { do: 'Rate = 10 / 25.2 s = 0.397 ML/s.', why: 'One oscillation is one monolayer.' },
            { do: '10 nm = 10 / 0.283 = 35.4 monolayers.', why: 'One monolayer of GaAs is 0.283 nm.' },
            { do: 'Time = 35.4 / 0.397 = 89 s.', why: 'Close the shutter after 89 s, or after the 35th oscillation.' },
          ]}
          answer={<p>0.397 ML/s, so a 10 nm well takes 89 s. Growers calibrate every cell this way before a run, because a RHEED period is a direct count of layers.</p>}
        />

        <Rail>
          <Takeaway>
            In layer by layer growth the RHEED intensity (1 − 2θ)² peaks
            once per completed layer. The period is the time to grow one
            monolayer.
          </Takeaway>

          <Trap
            claim="Strong RHEED oscillations mean the film is thick and well ordered."
            truth="They mean the surface is smooth now. Oscillations fade as the film roughens, and many good films grow by step flow, where atoms join step edges and the intensity stays constant."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="You raise the gallium cell from 1200 K to 1250 K. What happens to the RHEED period?"
          answer="It shortens from 2.52 s to 0.894 s, because the rate rises by 2.81 times to 1.12 ML/s and the period is one over the rate."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-strain') && (
      <Part
        id="part-strain"
        index={5}
        eyebrow="Strain and dots"
        title="Lattice mismatch, critical thickness and self-assembled quantum dots"
        lede="A film whose natural atom spacing differs from its substrate's is squeezed to fit. It can stay squeezed only up to a certain thickness."
      >
        <Split>
        <Prose>
          <p>
            The <b>lattice mismatch</b> between a film of lattice constant
            a<sub>f</sub> and a substrate of lattice constant a<sub>s</sub> is
            f = (a<sub>f</sub> − a<sub>s</sub>)/a<sub>s</sub>. AlAs on GaAs
            has f = 0.138%, almost a perfect fit. InAs on GaAs has f = 7.16%,
            a very poor one.
          </p>
          <p>
            For a mixed crystal such as In<sub>x</sub>Ga<sub>1−x</sub>As,
            <b> Vegard&apos;s law</b> takes the lattice constant as the
            weighted average of the two ends. With x = 0.2 that gives
            0.5734 nm and f = 1.43%.
          </p>
          <p>
            A thin mismatched film is <b>pseudomorphic</b>: it takes the
            substrate&apos;s spacing in the plane and stores the difference as
            elastic strain. The strain energy grows with thickness. Past the
            <b> critical thickness</b> h<sub>c</sub> it costs less to insert
            <b> misfit dislocations</b>, lines of missing atoms at the
            interface, than to keep straining. Matthews and Blakeslee balanced
            the two to get, for the common 60 degree dislocations,
          </p>
          <MathText value="h_c = \frac{b\,(1-\nu\cos^2\alpha)}{2\pi f\,(1+\nu)\cos\lambda}\left(\ln\frac{h_c}{b}+1\right)," display />
          <p>
            where b = a<sub>s</sub>/√2 is the dislocation&apos;s Burgers
            vector, ν = 0.31 is Poisson&apos;s ratio and α = λ = 60°. The
            equation has h<sub>c</sub> on both sides and is solved by
            iteration. The answer is roughly proportional to 1/f.
          </p>
          <p>
            <b>Quantum dots.</b> InAs on GaAs does not reach its critical
            thickness of 4.19 nm (14.8 monolayers). After about 1.7 monolayers
            of wetting layer it breaks into islands a few tens of nanometres
            across: Stranski-Krastanov growth. The islands relieve strain by
            bulging, without dislocations. Capped with GaAs, each island is a
            <b> self-assembled quantum dot</b>, a trap for one electron or one
            exciton, used as a bright single photon source.
          </p>
        </Prose>

        <Figure
          id="strain"
          label="How thick a strained layer can grow"
          caption="The Matthews-Blakeslee critical thickness of InGaAs on GaAs against the indium fraction x, on a log axis. Below the curve the layer is strained but free of dislocations. With x = 0.05 it may be 178 nm thick; with x = 0.1, 78.6 nm; with x = 0.2, 34.1 nm; with x = 0.3, 20.6 nm. Grown layers often exceed this equilibrium estimate for a while, because forming dislocations takes time."
        >
          <GrStrain />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A strained InGaAs quantum well"
          question="You want an In₀.₂Ga₀.₈As well on GaAs. Find the mismatch and the critical thickness. Is a 10 nm well safe?"
          steps={[
            { do: 'a = 0.2 × 0.60583 + 0.8 × 0.56533 = 0.57343 nm.', why: 'Vegard’s law between InAs and GaAs.' },
            { do: 'f = (0.57343 − 0.56533)/0.56533 = 1.43%.', why: 'The film is larger, so it is compressed in the plane.' },
            { do: 'b = 0.56533/√2 = 0.400 nm; iterating Matthews-Blakeslee gives h = 34.1 nm.', why: 'Start from any guess; the logarithm changes slowly.' },
          ]}
          answer={<p>f = 1.43% and h<sub>c</sub> = 34.1 nm, so a 10 nm well stays strained and free of dislocations. The strain also shifts its band edges, which designers use.</p>}
        />

        <Rail>
          <Takeaway>
            Mismatch f sets how thick a strained layer can be: about 1/f.
            Past h<sub>c</sub> dislocations form, or, as for InAs on GaAs,
            islands grow and become quantum dots.
          </Takeaway>

          <RealWorld title="Strain is a design tool">
            Silicon-germanium layers strain silicon quantum wells so that
            the two lowest conduction band valleys split, which silicon spin
            qubits need. Strained InGaAs wells are in most laser diodes.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="AlAs on GaAs has a mismatch of only 0.138%. Will a 200 nm AlAs layer form dislocations?"
          answer="No. Its critical thickness is 532 nm, so 200 nm stays strained and perfect. That near fit is why AlAs and GaAs are paired in so many heterostructures."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-cvd') && (
      <Part
        id="part-cvd"
        index={6}
        eyebrow="CVD"
        title="Chemical vapour deposition: growing a film from a reacting gas"
        lede="In CVD a precursor gas flows over a hot substrate and reacts on its surface, leaving the film behind. Two steps in series set the rate."
      >
        <Split>
        <Prose>
          <p>
            In <b>chemical vapour deposition</b> (CVD) a <b>precursor</b>{' '}
            gas, a molecule that carries the element we want, flows over the
            hot substrate. Silane, SiH₄, deposits silicon and leaves
            hydrogen; methane, CH₄, deposits carbon. The film grows wherever
            the surface is hot enough for the reaction.
          </p>
          <p>
            Two steps happen one after the other. Gas must <b>diffuse</b>{' '}
            through a slow boundary layer above the surface, and then it must
            <b> react</b> on the surface. Grove&apos;s model treats them like
            two resistors in series. The reaction rate grows with temperature
            as k<sub>s</sub> ∝ exp(−E<sub>a</sub>/kT), where E<sub>a</sub> is
            the activation energy. Transport, h<sub>g</sub>, hardly depends on
            temperature. The rate is
          </p>
          <MathText value="G = G_{\max}\,\frac{k_s}{k_s+h_g}." display />
          <p>
            When cold, the reaction is slow and is the limit: <b>reaction
            limited</b>, an Arrhenius straight line on Fig. 5. When hot, the
            reaction uses up gas as fast as it arrives: <b>transport
            limited</b>, flat. Our model takes E<sub>a</sub> = 1.5 eV and puts
            the crossover at 1000 K.
          </p>
          <p>
            <b>Graphene on copper.</b> Methane over copper foil near 1300 K
            grows graphene. Copper dissolves almost no carbon, so carbon
            stays on the surface and growth stops by itself once one layer
            covers the copper. On nickel, which dissolves carbon, extra layers
            come out of the metal as it cools. TMDs such as MoS₂ grow by CVD
            in a similar way, from sulfur vapour and a molybdenum oxide.
          </p>
        </Prose>

        <Figure
          id="cvd"
          label="The two regimes of CVD"
          caption="An Arrhenius plot: the rate on a log axis against 1000/T, so hotter is to the left. The dotted line is the pure reaction rate; the dashed line is the transport limit, 100 nm/min. At 800 K the rate is 1.27 nm/min and changes by 2.69% per kelvin. At 1000 K it is 50.0, half the limit. At 1200 K it is 94.8 and changes by only 0.0630% per kelvin."
        >
          <GrCvd />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How even is the film?"
          question="A wafer's temperature varies by 5 K across its face. Compare the rate spread at 800 K and at 1200 K."
          steps={[
            { do: 'At 800 K, G(805)/G(800) = 1.143: a 14.3% thicker film on the hot side.', why: 'Reaction limited: the rate follows exp(−Ea/kT).' },
            { do: 'Near 800 K a rise of ln2 kT²/Ea = 25.5 K doubles the rate.', why: 'Differentiate the exponent.' },
            { do: 'At 1200 K, G(1205)/G(1200) = 1.003: 0.3% thicker.', why: 'Transport limited: temperature hardly matters, gas flow does.' },
          ]}
          answer={<p>14.3% at 800 K against 0.3% at 1200 K. A reaction-limited process must hold the temperature very evenly, but then it coats every surface alike, which is why furnaces stack a hundred wafers. A transport-limited one must control the gas flow instead.</p>}
        />

        <Rail>
          <Takeaway>
            CVD is reaction limited when cold (control temperature) and
            transport limited when hot (control gas flow). The Arrhenius
            slope gives the activation energy.
          </Takeaway>

          <Trap
            claim="Hotter is always better for CVD, because the reaction is faster."
            truth="Past the crossover the rate stops rising, while unwanted reactions in the gas, rough films and diffusion between layers keep getting worse."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="On an Arrhenius plot of measured rates, the cold end falls by a factor e for every 0.0774 change in 1000/T. What is the activation energy?"
          answer="The slope is Ea/k = 1/(0.0774 × 10⁻³) = 12,920 K, so Ea = 12,920 × 8.617 × 10⁻⁵ eV = 1.11 eV."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-movpe-pld') && (
      <Part
        id="part-movpe-pld"
        index={7}
        eyebrow="MOVPE and PLD"
        title="MOVPE for devices in production, pulsed lasers for oxides"
        lede="Two more methods complete the toolkit. One makes most of the world's lasers and LEDs; the other grows the complex oxides other methods struggle with."
      >
        <Split>
        <Prose>
          <p>
            <b>MOVPE</b> (metal-organic vapour phase epitaxy, also called
            MOCVD) is CVD for III-V semiconductors. The group III element
            travels as a metal-organic molecule such as trimethylgallium,
            Ga(CH₃)₃, and the group V element as a hydride such as arsine,
            AsH₃. On a substrate near 900 K they react:
            Ga(CH₃)₃ + AsH₃ → GaAs + 3 CH₄. MOVPE runs at 10³ to 10⁵ Pa and
            is usually transport limited, so its rate is set by the gas
            flows. It has no RHEED, because electrons cannot cross a gas, but
            it grows many wafers at once.
          </p>
          <p>
            <b>Pulsed laser deposition</b> (PLD) fires short ultraviolet
            pulses, often from a KrF excimer laser at 248 nm, at a target of
            the material. Each pulse vaporises a thin surface layer into a
            bright <b>plume</b> of atoms and ions that flies to the
            substrate. Because the pulse heats the surface so fast, all
            elements leave together: the film keeps the target&apos;s
            composition. That <b>stoichiometric transfer</b> is what makes PLD
            the method for complex oxides with four or five elements, such as
            the cuprate superconductors. A background of oxygen, up to tens of
            pascals, keeps the oxide oxygenated.
          </p>
          <p>
            Fig. 6 sorts the methods by working pressure. MBE is a beam;
            CVD and MOVPE are flowing gas; PLD can be either.
          </p>
        </Prose>

        <Figure
          id="methods"
          label="Four ways to grow a film"
          caption="Typical working pressures, on a log axis (orders of magnitude). The dashed line at 0.034 Pa is where the mean free path equals a 0.2 m throw: left of it atoms fly as a beam, right of it they diffuse through gas. MBE (10⁻⁸ to 10⁻⁴ Pa) is always a beam; low pressure CVD (10 to 100 Pa) and MOVPE (10³ to 10⁵ Pa) are always gas; PLD (10⁻⁵ to 30 Pa) is a beam in vacuum and a gas in oxygen."
        >
          <GrMethods />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Counting pulses in PLD"
          question="A KrF laser at 248 nm deposits 0.02 nm of SrTiO₃ per pulse at 5 pulses a second. SrTiO₃ has a cubic cell 0.3905 nm thick. How many pulses make one unit cell, how long does it take, and what is the photon energy?"
          steps={[
            { do: '0.3905 / 0.02 = 19.5 pulses per unit cell.', why: 'The deposit per pulse here is a typical value, assumed for the example.' },
            { do: '19.5 / 5 per second = 3.9 s per unit cell.', why: 'Comparable to MBE’s seconds per layer, so RHEED oscillations are seen in PLD too.' },
            { do: 'E = hc/λ = 1239.8 eV nm / 248 nm = 5.00 eV.', why: 'Enough to break bonds in the target directly, not only to heat it.' },
          ]}
          answer={<p>19.5 pulses and 3.9 s per unit cell, with 5.00 eV photons. Growers count pulses, or RHEED oscillations, to stop at a chosen number of cells.</p>}
        />

        <Rail>
          <Takeaway>
            MOVPE is gas-phase epitaxy for III-V devices at scale. PLD moves
            a target&apos;s exact composition to the film, which suits
            complex oxides.
          </Takeaway>

          <RealWorld title="Which method for which material">
            Quantum dots and wells for single photon sources: MBE. Lasers
            and LEDs in production: MOVPE. Graphene and TMDs over large
            areas: CVD. Cuprate and other oxide films: PLD. Bi₂Se₃ topological
            insulator films: MBE. Aluminium and niobium for superconducting
            qubits: evaporation and sputtering in high vacuum.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why can MBE watch growth with RHEED while MOVPE cannot?"
          answer="RHEED electrons need a long mean free path to reach the surface and the screen. At MOVPE pressures of 10³ to 10⁵ Pa the mean free path is micrometres or less, so the electrons scatter in the gas. Optical methods such as reflectance are used instead."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-bulk') && (
      <Part
        id="part-bulk"
        index={8}
        eyebrow="Bulk crystals"
        title="Growing large single crystals from a melt"
        lede="Every wafer starts as a single crystal grown from a melt. How impurities spread through that crystal is set by one number per impurity."
      >
        <Split>
        <Prose>
          <p>
            In the <b>Czochralski</b> method a small seed crystal is dipped
            into molten silicon held in a quartz crucible and slowly pulled up
            while rotating. The melt freezes onto the seed in the same
            crystal orientation, producing a cylindrical <b>boule</b> up to
            300 mm across.
          </p>
          <p>
            An impurity usually prefers the liquid. Its <b>segregation
            coefficient</b> k is the ratio of its concentration in the solid
            to that in the liquid at the freezing surface. For k &lt; 1 the
            rejected impurity piles up in the shrinking melt, so the crystal
            grows richer in it toward the tail. If the melt stays mixed, the
            concentration in the solid when a fraction f<sub>s</sub> has frozen
            is the <b>Scheil</b> profile
          </p>
          <MathText value="\frac{C_s}{C_0} = k\,(1-f_s)^{k-1}," display />
          <p>
            where C<sub>0</sub> is the starting concentration in the melt.
            Boron in silicon (k = 0.8) changes little along the boule;
            phosphorus (0.35) and gallium (0.008) change a lot.
          </p>
          <p>
            <b>Float zone</b> growth avoids the crucible. A narrow molten zone
            is moved along a rod with an induction coil, held only by surface
            tension. With no quartz touching the melt, the crystal has far
            less oxygen; float zone silicon is the purest, highest resistivity
            silicon made. <b>Bridgman</b> growth instead moves a sealed
            ampoule of melt slowly through a temperature gradient. It is used
            for GaAs, CdTe and for many research crystals, including bulk
            topological insulators such as Bi₂Se₃.
          </p>
        </Prose>

        <Figure
          id="scheil"
          label="A dopant along a Czochralski boule"
          caption="The Scheil profile of three dopants in silicon against the fraction of the melt solidified, on a log axis. At half way, boron is 0.919 of the starting melt concentration, phosphorus 0.549, gallium 0.0159. At 90% they are 1.27, 1.56 and 0.0785. Boron, with k closest to 1, varies least."
        >
          <GrScheil />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Resistivity along a boule"
          question="Resistivity is inversely proportional to the dopant concentration. Compare the resistivity at the seed end and at 90% solidified for boron and for phosphorus doping."
          steps={[
            { do: 'Seed end: Cs/C0 = k. Boron 0.8, phosphorus 0.35.', why: 'At fs = 0 the Scheil formula gives k.' },
            { do: 'At 90%: boron 0.8 × 0.1 to the −0.2 = 1.27; phosphorus 0.35 × 0.1 to the −0.65 = 1.56.', why: 'Evaluate k (1 − fs) to the power k − 1.' },
            { do: 'Ratios: boron 1.58, phosphorus 4.47.', why: 'Divide the tail value by the seed value.' },
          ]}
          answer={<p>The resistivity falls 1.58 times along a boron-doped boule but 4.47 times along a phosphorus-doped one. Wafer makers sort wafers by resistivity, and the useful length of an n-type boule is shorter.</p>}
        />

        <Rail>
          <Takeaway>
            A dopant with k &lt; 1 is rejected into the melt, so a
            Czochralski crystal gets richer along its length. Float zone is
            purer because no crucible touches the melt.
          </Takeaway>

          <Trap
            claim="A crystal grown from a well-mixed melt has the same dopant level everywhere."
            truth="Only if k = 1. Mixing keeps the liquid uniform, but the liquid itself is getting richer as the solid rejects the dopant."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Gallium has k = 0.008 in silicon. Why is it a poor choice for doping a Czochralski boule?"
          answer="Almost all of it stays in the melt: the seed end gets 0.008 of the melt concentration and the 90% point 0.0785, a 9.8 times change. Large amounts must be added and the doping varies strongly along the crystal."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-purity') && (
      <Part
        id="part-purity"
        index={9}
        eyebrow="Defects and isotopes"
        title="Why defects cost coherence, and the purest silicon"
        lede="A qubit stays coherent only while its environment is quiet. Defects and nuclear spins in the host crystal are the noise."
      >
        <Split>
        <Prose>
          <p>
            A <b>defect</b> is any break in the perfect crystal: a missing
            atom (vacancy), an extra one, a foreign atom, a dislocation, or a
            rough interface. Defects matter to qubits because they create
            fluctuating electric and magnetic fields. In superconducting
            qubits, atoms that can tunnel between two positions in amorphous
            oxides and at interfaces, called <b>two-level systems</b>, absorb
            the qubit&apos;s energy; they are a leading limit on transmon T1,
            the energy relaxation time. Charge traps near a silicon quantum
            dot shift its energy at random, which is charge noise.
          </p>
          <p>
            Nuclear spins are a quieter but universal defect. Natural silicon
            is 92% ²⁸Si, which has no nuclear spin, and 4.685% ²⁹Si, which
            has spin ½. An electron spin in a quantum dot overlaps tens of
            thousands of nuclei, and the ²⁹Si among them add up to a random
            magnetic field, the <b>spin bath</b>, that changes slowly from run
            to run. It sets the dephasing time T2*, the time over which
            repeated runs lose phase relative to each other.
          </p>
          <p>
            <b>Isotopic purification</b> removes the ²⁹Si. Silicon is
            converted to a gas such as SiF₄ and the isotopes are separated
            by mass in centrifuges. Grown into crystals or into epitaxial
            layers, ²⁸Si with 800 ppm of ²⁹Si or less has made silicon one of
            the quietest hosts for spin qubits. For a dilute bath the field
            spread scales as the square root of the number of spins, so T2*
            grows as 1/√c with the ²⁹Si concentration c. Diamond has the same
            story with ¹³C (1.1% natural), which the qubits of{' '}
            <LessonLink id="diamond_and_spin_qubits" /> also benefit from
            removing.
          </p>
        </Prose>

        <Figure
          id="isotope"
          label="The spin bath under a silicon qubit"
          caption="A top view of a 20 × 20 × 5 nm box, about the volume an electron in a silicon quantum dot spreads over, holding 99,880 silicon atoms. Each grey dot stands for ten ²⁹Si nuclear spins. Natural silicon places about 4,680 of them under the electron; silicon purified to 800 ppm places 80, and to 50 ppm, 5. T2* grows 7.65 times at 800 ppm and 30.6 times at 50 ppm."
        >
          <GrIsotope />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Counting the spin bath"
          question="Silicon has 8 atoms in a cubic cell of side 0.5431 nm. How many ²⁹Si nuclei sit in a 20 × 20 × 5 nm box in natural silicon and at 800 ppm, and how much longer is T2*?"
          steps={[
            { do: 'Density = 8/(0.5431 nm)³ = 4.99 × 10²⁸ per m³, or 49.9 per nm³.', why: 'Eight atoms per cubic cell.' },
            { do: 'Box = 2,000 nm³, so 99,880 atoms.', why: 'Volume times density.' },
            { do: 'Natural: 4.685% gives 4,680 spins. At 800 ppm: 80.', why: 'Multiply by the ²⁹Si fraction.' },
            { do: 'T2* gain = √(0.04685/0.0008) = 7.65.', why: 'T2* scales as 1/√c in a dilute bath.' },
          ]}
          answer={<p>About 4,680 spins in natural silicon and 80 at 800 ppm, so T2* is 7.65 times longer. At that point charge noise, not the spin bath, often limits the qubit.</p>}
        />

        <Rail>
          <Takeaway>
            Defects make noise, and nuclear spins are a defect too.
            Purifying silicon to ²⁸Si removes the spin bath; T2* grows as
            1/√c.
          </Takeaway>

          <RealWorld title="Growth sets coherence">
            Transmon coherence rose as films and substrates were cleaned and
            interfaces etched; spin qubit coherence rose with ²⁸Si. In both,
            progress came from the crystal grower as much as from the circuit
            designer.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Purifying further, from 800 ppm to 50 ppm, removes 16 times as many spins. How much does T2* gain from that step?"
          answer="Four times: the square root of 16. From natural silicon the total gain is 30.6, which is 7.65 × 4."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={10}
        eyebrow="The chapter on one page"
        title="What the chapter showed, and what each claim rests on"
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
            Vacuum and beams give layer by layer control; gases give scale;
            lasers give composition; melts give bulk crystals. Purity and
            perfection, set at growth, become a qubit&apos;s coherence.
          </Takeaway>

          <SelfCheck
            question="You need a 5 nm InAs-rich quantum well with sharp interfaces, checked layer by layer during growth. Which method, and why?"
            answer="MBE. It works in ultra-high vacuum, so the film is clean; shutters switch in less than one layer's growth time, so interfaces are sharp; and RHEED counts the layers as they grow."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here, and so does QTM 09, Introduction to Quantum Materials. The lab below has five benches: a pressure ladder, an MBE gallium cell with its RHEED trace, the critical thickness of InGaAs, a CVD reactor across its two regimes, and a Czochralski boule with three dopants.</>}
        settled={[
          'Compute a mean free path and a monolayer time, and say why epitaxy needs ultra-high vacuum.',
          'Get an MBE growth rate from a cell temperature, and read one from RHEED oscillations.',
          'Name the three growth modes and say how self-assembled dots form.',
          'Compute a lattice mismatch and estimate a critical thickness.',
          'Tell reaction-limited from transport-limited CVD.',
          'Choose a growth method for a material.',
          'Predict a dopant profile along a Czochralski crystal.',
          'Explain how defects and nuclear spins cost coherence.',
        ]}
        deferred={[
          {
            k: 'Where the materials go',
            v: <>Silicon and diamond spin qubits are in <LessonLink id="diamond_and_spin_qubits" />; the junctions made from aluminium films are in <LessonLink id="superconducting_chip" />; quantum dot photon sources and other platforms are compared in <LessonLink id="qubit_modalities" />.</>,
          },
          {
            k: 'Not covered',
            v: 'Sputtering and electron-beam evaporation in detail, atomic layer deposition, lithography and etching, and the characterisation tools (X-ray diffraction, electron microscopy, Hall measurements) that check what was grown.',
          },
          {
            k: 'Further reading',
            v: 'M. Ohring, Materials Science of Thin Films: the chapters on vacuum science, evaporation, chemical vapour deposition and epitaxy. M. A. Herman and H. Sitter, Molecular Beam Epitaxy: effusion cells and RHEED. M. P. Marder, Condensed Matter Physics, 2nd ed. (2010): the opening chapters on crystals and how they form. J. W. Matthews and A. E. Blakeslee, J. Cryst. Growth 27, 118 (1974). X. Li et al., Science 324, 1312 (2009), graphene on copper.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
