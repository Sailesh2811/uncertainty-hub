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
import MgZeeman from './figures/MgZeeman.jsx'
import MgCurie from './figures/MgCurie.jsx'
import MgExchange from './figures/MgExchange.jsx'
import MgMeanField from './figures/MgMeanField.jsx'
import MgOrder from './figures/MgOrder.jsx'
import MgHall from './figures/MgHall.jsx'
import MgMagnetoresistance from './figures/MgMagnetoresistance.jsx'
import MgIsolator from './figures/MgIsolator.jsx'
import MgDimer from './figures/MgDimer.jsx'
import MgMott from './figures/MgMott.jsx'
import './chapters.css'

/**
 * Correlated Systems and Magnetism, the second lesson of QTM 09 Introduction
 * to Quantum Materials (AICTE: correlated systems; para- and ferromagnetism;
 * Hall effect, magnetoresistance; Faraday and Kerr effects).
 *
 * Follows Blundell, Magnetism in Condensed Matter (isolated magnetic moments,
 * interactions, order and broken symmetry, the Hubbard model), Kittel,
 * Introduction to Solid State Physics (paramagnetism, ferromagnetic order,
 * the Hall effect) and Marder, Condensed Matter Physics, 2nd ed. (magnetism,
 * electrons in strong interaction).
 *
 *  - 01 moments and the Bohr magneton; a spin in a field.
 *  - 02 Curie paramagnetism, and Pauli's much weaker version.
 *  - 03 exchange: where parallel spins come from.
 *  - 04 mean field: solving for the magnetisation.
 *  - 05 real ferromagnets, Curie-Weiss, domains and hysteresis.
 *  - 06 the Hall effect.
 *  - 07 magnetoresistance, GMR and TMR.
 *  - 08 Faraday and Kerr: magnetism seen by light.
 *  - 09 the two-site Hubbard model and superexchange.
 *  - 10 the Mott insulator.
 *  - 11 the lesson on one page.
 *
 * Every number comes from lib/materials/magnetism.js; the chapter test pins
 * them.
 */

const FIGURES = ['zeeman', 'curie', 'exchange', 'meanfield', 'order', 'hall', 'mr', 'isolator', 'dimer', 'mott']

const RECORD = [
  { k: 'Assumes', v: <>Spin one half and adding two spins from <LessonLink id="angular_momentum_and_spin" />, why two electrons need an antisymmetric state from <LessonLink id="identical_particles" />, and bands, holes and the Fermi energy from <LessonLink id="band_theory" />.</> },
  { k: 'Figures', v: '10, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Ten worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'An electron spin carries one Bohr magneton, μB = eħ/2m. A field splits its two levels by 2μB B.', rests: 'μB = 5.788 × 10⁻⁵ eV/T: 0.116 meV and 28.0 GHz per tesla, against kT = 25.85 meV at 300 K (Fig. 1).' },
  { claim: 'A paramagnet of free spins one half has M/Ms = tanh(μB B/kT), the Curie law at small fields.', rests: '1 T: 0.00224 at 300 K, 0.586 at 1 K; 5 T at 2 K gives 0.933. Pauli is 0.0055 of Curie for copper (Fig. 2).' },
  { claim: 'Parallel spins come from exchange, the Coulomb energy made spin dependent by the Pauli principle, not from magnetic forces.', rests: 'Dipole coupling at 0.3 nm is 0.023 K; iron orders at 1043 K, about 45,000 times more energy (Fig. 3).' },
  { claim: 'Mean field: each moment feels its neighbours as an extra field, and m = tanh((Tc/T) m) has a nonzero answer only below Tc.', rests: 'm = 0.958 at 0.5 Tc, 0.525 at 0.9 Tc, 0.173 at 0.99 Tc; above Tc only m = 0 (Fig. 4).' },
  { claim: 'Above Tc the response follows Curie-Weiss, χ ∝ 1/(T − Tc). Real magnets split into domains, which gives hysteresis.', rests: 'At 1.1 Tc the response is 11.0 times a free paramagnet. Gadolinium (292 K) is not magnetic at 300 K (Fig. 5).' },
  { claim: 'The Hall voltage IB/(net) counts the carriers and its sign says whether they are electrons or holes.', rests: 'Copper film −0.737 µV; a silicon plate −62.4 mV from a thousandth of the current (Fig. 6).' },
  { claim: 'One kind of carrier gives no magnetoresistance. Two kinds give a resistance that rises with B.', rests: 'Compensated, μ = 1 m²/(V s): 100% at 1 T, 400% at 2 T; half as many holes: 80.0% at 1 T, levelling off at 800% (Fig. 7).' },
  { claim: 'A magnetised material turns the polarisation of light, and the sense of the turn is set by B, so a Faraday isolator passes light one way only.', rests: 'TGG at 1064 nm: 19.6 mm for 45° at 1 T; a 1° error still isolates by 29.1 dB (Fig. 8).' },
  { claim: 'Two electrons on two sites with repulsion U pair as a singlet, below the triplet by J = 4t²/U when U is large: superexchange.', rests: 't = 1 eV, U = 10 eV: J = 0.385 eV against 0.400 eV, and both electrons share a site 3.6% of the time (Fig. 9).' },
  { claim: 'With one electron per site and U larger than the bandwidth, band theory\'s metal is an insulator: a Mott insulator.', rests: 'U = 1.5 W leaves a gap of 0.50 W (Fig. 10).' },
]

export default function MagnetismChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('correlated_systems_and_magnetism', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="correlated_systems_and_magnetism"
        title="Correlated Systems and Magnetism"
        lede="Band theory treats each electron as if it moved alone. That works for copper and silicon, and it says nothing about why iron is a magnet. This lesson starts from single spins in a field, finds where parallel spins come from, and solves for the magnetisation of a ferromagnet. Then it turns to the measurements that read magnetism and carriers: the Hall effect, magnetoresistance, and the Faraday and Kerr rotations of light. It ends where electrons stop moving alone: the Hubbard model and the Mott insulator."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Compute a Zeeman splitting and say when a field beats temperature.</li>
            <li>Find the magnetisation of a paramagnet from tanh(μB B/kT), and explain why metals are only weakly paramagnetic.</li>
            <li>Explain exchange as Coulomb energy plus the Pauli principle.</li>
            <li>Solve the mean-field equation for a ferromagnet and read off its Curie temperature behaviour.</li>
            <li>Get a carrier density and sign from a Hall measurement.</li>
            <li>Say when magnetoresistance appears and how GMR and TMR read data.</li>
            <li>Size a Faraday isolator and estimate a Kerr signal.</li>
            <li>Solve the two-site Hubbard model, derive superexchange and explain a Mott insulator.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-moments') && (
      <Part
        id="part-moments"
        index={1}
        eyebrow="Moments"
        title="An electron is a small magnet"
        lede="Every electron carries a magnetic moment. A field splits its two spin states, and the size of the split, against kT, decides everything in the next part."
      >
        <Split>
        <Prose>
          <p>
            A <b>magnetic moment</b> μ is what a field acts on. In a field B
            it has energy −μ·B, lowest when it points along the field. A loop
            of current I around an area A has a moment IA.
          </p>
          <p>
            Picture an electron on a circular orbit of radius r at speed v.
            It passes any point every 2πr/v seconds, which is a current
            ev/(2πr). Times the area πr² that gives μ = evr/2. The angular
            momentum is L = mvr, so μ = (e/2m)L. With L = ħ, the quantum of
            angular momentum, the moment is the <b>Bohr magneton</b>
          </p>
          <MathText value="\mu_B \;=\; \frac{e\hbar}{2m} \;=\; 9.274 \times 10^{-24}\ \mathrm{J\,T^{-1}} \;=\; 5.788 \times 10^{-5}\ \mathrm{eV\,T^{-1}}." display />
          <p>
            The electron&apos;s spin carries a moment of almost exactly one
            μB, although its spin is only ħ/2: the <b>g factor</b> of the
            spin is 2, not 1. A spin one half has two states in a field. The
            moment along B sits at −μB B, against B at +μB B, so the
            <b> Zeeman splitting</b> is 2μB B.
          </p>
          <p>
            At 1 T that is 0.116 meV, a photon of 28.0 GHz. Room temperature
            gives kT = 25.85 meV, more than two hundred times larger. So at
            room temperature thermal jiggling wins easily and the two levels
            are almost equally filled. That is Fig. 1 at 300 K.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="zeeman"
            label="A spin in a field"
            caption="The two levels of an electron spin against the field B: the moment along B (blue) falls, the moment against B rises, and they are 2μB B apart. The bars on the right are the share of spins in each level at the chosen temperature. At 300 K and 1 T the bars are nearly equal, because the splitting of 0.116 meV is tiny next to kT. At 1 K they are very unequal."
          >
            <MgZeeman />
          </Figure>
          <Takeaway>
            An electron spin carries one Bohr magneton. A field splits its
            two levels by 2μB B, which is 0.116 meV or 28.0 GHz per tesla.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="When does a field beat temperature?"
          question="At what temperature does μB B equal kT in a field of 1 T?"
          steps={[
            { do: 'μB/k = 9.274 × 10⁻²⁴ / 1.381 × 10⁻²³ = 0.672 K per tesla.', why: 'Divide the moment by Boltzmann\'s constant.' },
            { do: 'So μB B = kT at T = 0.672 K for B = 1 T.', why: 'Linear in B: at 10 T it is 6.72 K.' },
          ]}
          answer={<p>About 0.67 K per tesla. To line spins up with a laboratory magnet you need liquid helium temperatures. The same 28.0 GHz per tesla sets the frequency of electron spin resonance, used to drive the electron spins of <LessonLink id="diamond_and_spin_qubits" />.</p>}
        />

        <SelfCheck
          question="A g = 2 electron spin sits in 0.35 T. What microwave frequency flips it?"
          answer="28.0 GHz per tesla times 0.35 T is 9.8 GHz. That is the X band used by most electron spin resonance machines."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-paramagnetism') && (
      <Part
        id="part-paramagnetism"
        index={2}
        eyebrow="Paramagnetism"
        title="Free moments line up only when it is cold"
        lede="A paramagnet has moments that do not talk to each other. A field lines them up a little, and less the hotter it is."
      >
        <Split>
        <Prose>
          <p>
            Take n independent spins one half per cubic metre at temperature
            T. Each sits in the lower level with Boltzmann weight e<sup>x</sup>{' '}
            and in the upper with e<sup>−x</sup>, where x = μB B/kT. The
            average moment along B is μB times the difference of the two
            probabilities:
          </p>
          <MathText value="\frac{M}{M_s} \;=\; \frac{e^{x} - e^{-x}}{e^{x} + e^{-x}} \;=\; \tanh\!\left(\frac{\mu_B B}{k T}\right)." display />
          <p>
            Here M<sub>s</sub> = nμB is the saturation magnetisation, every
            moment along B. This is the <b>Brillouin function</b> for spin
            one half. At 1 T and 300 K, x = 0.00224 and M/M<sub>s</sub> =
            0.00224. At 1 K the same field gives 0.586; at 5 T and 2 K,
            0.933.
          </p>
          <p>
            For small x, tanh x ≈ x, so M = nμB²B/kT. The
            <b> susceptibility</b> χ = μ<sub>0</sub>M/B is then
            μ<sub>0</sub>nμB²/kT, falling as 1/T. That is the
            <b> Curie law</b>, and paramagnetic salts follow it closely.
          </p>
          <p>
            <b>Metals are different.</b> Conduction electrons fill a Fermi
            sea, two per level (<LessonLink id="band_theory" />). An electron
            deep in the sea cannot flip its spin, because the state it would
            go to is taken. Only electrons within about kT of the Fermi
            energy E<sub>F</sub> can respond. The result is
            <b> Pauli paramagnetism</b>, smaller than Curie&apos;s by about
            (3/2)kT/E<sub>F</sub> and nearly independent of temperature. For
            copper at 300 K that ratio is 0.0055.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="curie"
            label="Curie paramagnetism"
            caption="The magnetisation of free spins one half, as a share of saturation, against B at four temperatures. Choose a temperature and a field to read M/Ms (cyan dot). At 300 K the curve is flat at almost zero all the way to 10 T. At 1 K it rises steeply: 0.586 at 1 T, and almost 1 by 4 T."
          >
            <MgCurie />
          </Figure>
          <Trap
            claim="A strong magnet will line up the spins in a cup of a paramagnetic salt at room temperature."
            truth="At 300 K even 10 T gives M/Ms of 0.0224, about 2%. Thermal motion wins until the temperature is near a kelvin per tesla."
          />
        </Rail>
        </Split>

        <Split lean>
        <Worked
          title="A paramagnetic salt in a cryostat"
          question="A salt of spin one half ions sits in 5 T at 2 K. What share of saturation does it reach, and what happens at 300 K?"
          steps={[
            { do: 'x = μB B/kT = 0.672 × 5 / 2 = 1.679.', why: '0.672 K per tesla from part 01.' },
            { do: 'tanh(1.679) = 0.933.', why: 'Nearly saturated.' },
            { do: 'At 300 K, x = 0.0112, and tanh x is the same 0.0112.', why: 'In the Curie regime tanh x ≈ x.' },
          ]}
          answer={<p>93.3% at 2 K, about 1% at 300 K. Cooling a salt while it sits in a strong field, then turning the field down slowly, is adiabatic demagnetisation, an old route to millikelvin temperatures.</p>}
        />

        <Rail>
          <Takeaway>
            Free spins: M/Ms = tanh(μB B/kT), so χ ∝ 1/T at small fields.
            Metal electrons give only Pauli paramagnetism, about (3/2)kT/EF
            of that.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Copper has n = 8.47 × 10²⁸ conduction electrons per m³ and EF = 7.03 eV. If they were free spins, the Curie susceptibility at 300 K would be 2.21 × 10⁻³. What does the Pauli estimate give?"
          answer="Multiply by (3/2)kT/EF = 1.5 × 0.02585 / 7.03 = 0.0055: about 1.22 × 10⁻⁵. Copper is in fact very slightly diamagnetic overall, because its filled inner shells push back against a field a little more than this."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-exchange') && (
      <Part
        id="part-exchange"
        index={3}
        eyebrow="Exchange"
        title="Why neighbouring spins care which way the other points"
        lede="Iron stays magnetised to 1043 K. Magnetic forces between moments are far too weak for that. The real cause is electric repulsion, filtered through the Pauli principle."
      >
        <Split>
        <Prose>
          <p>
            Two electrons need a total state that changes sign when they are
            swapped (<LessonLink id="identical_particles" />). The state is a
            space part times a spin part, so one must be symmetric and the
            other antisymmetric.
          </p>
          <p>
            Two spins one half add to total spin 0 or 1
            (<LessonLink id="angular_momentum_and_spin" />). The
            <b> singlet</b> (S = 0, one state) is antisymmetric in spin, so
            its space part is symmetric. The <b>triplet</b> (S = 1, three
            states) is symmetric in spin, so its space part is
            antisymmetric, and an antisymmetric space part is zero where the
            two electrons are at the same place.
          </p>
          <p>
            Electrons repel. In the triplet they keep apart, so their Coulomb
            energy is lower; in the singlet they can meet. The energy now
            depends on the spins, although no magnetic force appears. This is
            <b> exchange</b>. It is written as an effective spin Hamiltonian
          </p>
          <MathText value="H \;=\; -J\,\mathbf{S}_1 \cdot \mathbf{S}_2, \qquad J = E_{\text{singlet}} - E_{\text{triplet}}," display />
          <p>
            with spins in units of ħ. S1·S2 is +1/4 in the triplet and −3/4
            in the singlet, so the two levels are |J| apart. If J &gt; 0 the
            triplet is lower and neighbours line up: <b>ferromagnetic</b>{' '}
            coupling. If J &lt; 0 the singlet is lower and neighbours point
            opposite: <b>antiferromagnetic</b>. Inside one atom J is
            positive, which is Hund&apos;s first rule. Between atoms it can
            have either sign; part 09 finds a case where it is negative.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="exchange"
            label="Exchange as a splitting"
            caption="The two spin states of a pair of electrons under H = −J S1·S2. Choose the sign of J. With J > 0 the triplet (three states, spins parallel) is lower. With J < 0 the singlet (one state, spins antiparallel) is lower. Either way the two levels are |J| apart."
          >
            <MgExchange />
          </Figure>
          <Takeaway>
            Exchange is Coulomb repulsion plus the Pauli principle. It acts
            as −J S1·S2: J &gt; 0 favours parallel spins, J &lt; 0
            antiparallel.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="Magnetic forces are far too weak"
          question="Two moments of one Bohr magneton sit 0.3 nm apart. Compare their dipole energy μ0μB²/(4πr³) with kT at iron's Curie temperature, 1043 K."
          steps={[
            { do: 'μ0μB²/(4πr³) = 10⁻⁷ × (9.274 × 10⁻²⁴)² / (0.3 × 10⁻⁹)³ = 3.19 × 10⁻²⁵ J.', why: 'μ0/4π = 10⁻⁷ T m/A.' },
            { do: 'That is 1.99 × 10⁻⁶ eV, or 0.023 K in temperature units.', why: 'Divide by e, or by k.' },
            { do: 'kTc for iron is 0.0899 eV, about 45,000 times more.', why: 'k × 1043 K.' },
          ]}
          answer={<p>Dipole forces would order iron at a few hundredths of a kelvin. The energy that holds iron&apos;s spins parallel to 1043 K is exchange, tens of millielectronvolts.</p>}
        />

        <SelfCheck
          question="In the hydrogen molecule the two electrons form a bond with spins opposite. Is J positive or negative there?"
          answer="Negative. The singlet is the lower state, so J = E(singlet) − E(triplet) is below zero: antiferromagnetic coupling. In a bond the symmetric space state lets both electrons sit between the protons, which gains more than the repulsion costs."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-ferro') && (
      <Part
        id="part-ferro"
        index={4}
        eyebrow="Mean field"
        title="Solving for the magnetisation of a ferromagnet"
        lede="Each spin feels its neighbours through exchange. Replace the neighbours by their average and the problem becomes one equation for one number."
      >
        <Split>
        <Prose>
          <p>
            A spin with z neighbours, each coupled by J, feels an energy that
            depends on where the neighbours point. The <b>mean-field
            approximation</b> replaces each neighbour by its average. The
            neighbours then act like an extra magnetic field proportional to
            the magnetisation itself, the <b>Weiss field</b>.
          </p>
          <p>
            Write m = M/M<sub>s</sub>. Each spin is a free spin of part 02,
            but in the field plus the Weiss field, so
          </p>
          <MathText value="m \;=\; \tanh\!\left(\frac{\mu_B B}{kT} + \frac{T_c}{T}\, m\right), \qquad k T_c = \frac{zJ}{4}." display />
          <p>
            The unknown m sits on both sides. The answer must be
            <b> self-consistent</b>: the magnetisation the spins produce has
            to be the one they feel.
          </p>
          <p>
            Set B = 0 and draw both sides against m (Fig. 4). The line y = m
            and the curve y = tanh((T<sub>c</sub>/T) m) always cross at
            m = 0. Near m = 0 the curve has slope T<sub>c</sub>/T. Above
            T<sub>c</sub> the slope is below 1 and m = 0 is the only answer:
            no field, no magnetisation. Below T<sub>c</sub> the curve starts
            steeper than the line and crosses it again at a nonzero m. The
            spins order on their own. That is <b>spontaneous
            magnetisation</b>, and T<sub>c</sub> is the <b>Curie
            temperature</b>.
          </p>
          <p>
            The answers: m = 0.958 at 0.5 T<sub>c</sub>, 0.525 at 0.9
            T<sub>c</sub>, 0.173 at 0.99 T<sub>c</sub>. Just below
            T<sub>c</sub>, expanding tanh gives m ≈ √(3(1 − T/T<sub>c</sub>)),
            which at 0.99 T<sub>c</sub> is 0.173 as well.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="meanfield"
            label="The self-consistency equation"
            caption="The line y = m (dashed) and the curve y = tanh((Tc/T) m) (blue). Their crossing is the magnetisation (cyan dot). Move T/Tc. At 0.5 the crossing is at 0.958. At 1 and above the curve starts flatter than the line and the only crossing is at zero. The grey staircase repeats m ← tanh((Tc/T) m) from 0.3: at 0.5 it climbs to the answer, above Tc it slides to zero."
          >
            <MgMeanField />
          </Figure>
          <Takeaway>
            Mean field: m = tanh((Tc/T) m) at zero field. Below Tc it has a
            nonzero solution, the spontaneous magnetisation; above Tc only
            m = 0.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="Iron's exchange from its Curie temperature"
          question="Iron is body-centred cubic, so each atom has z = 8 nearest neighbours, and Tc = 1043 K. What J does mean field need?"
          steps={[
            { do: 'J = 4kTc/z = 4 × 0.0899 eV / 8.', why: 'Rearrange kTc = zJ/4.' },
            { do: 'J = 0.045 eV.', why: 'Tens of meV: the scale part 03 promised.' },
          ]}
          answer={<p>About 45 meV per pair. Mean field overestimates Tc, because it ignores the fluctuations that disorder spins near the transition, so the true J is somewhat larger. Iron&apos;s moment is also not a simple spin one half; treat this as an order of magnitude.</p>}
        />

        <SelfCheck
          question="Solve m = tanh(2m) by repeating m ← tanh(2m) from m = 0.3. What do the first two steps give, and where does it settle?"
          answer="tanh(0.6) = 0.537, then tanh(1.074) = 0.791, and it settles at 0.958. T/Tc = 0.5 here, because Tc/T = 2."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-order') && (
      <Part
        id="part-order"
        index={5}
        eyebrow="Real ferromagnets"
        title="Curie temperatures, Curie-Weiss, domains and hysteresis"
        lede="One curve m(T/Tc) covers every mean-field magnet. Real materials differ in their Tc, and a lump of iron is usually not a magnet at all."
      >
        <Split>
        <Prose>
          <p>
            Mean field gives the same curve m(T/T<sub>c</sub>) for every
            ferromagnet; the material only sets T<sub>c</sub>. Iron orders
            below 1043 K, cobalt below 1388 K, nickel below 627 K and
            gadolinium below 292 K. At 300 K iron and cobalt are almost
            saturated (m = 0.998 and 1.000), nickel is at 0.965, and
            gadolinium, just above its T<sub>c</sub>, has no spontaneous
            magnetisation.
          </p>
          <p>
            <b>Above T<sub>c</sub></b> the spins are disordered, but exchange
            still helps a field line them up. Expanding the mean-field
            equation for small m gives the <b>Curie-Weiss law</b>
          </p>
          <MathText value="\chi \;=\; \frac{C}{T - T_c}," display />
          <p>
            the Curie law with T replaced by T − T<sub>c</sub>. It grows
            without limit as T falls to T<sub>c</sub>. At 1.1 T<sub>c</sub>{' '}
            the response is 11.0 times that of free spins, which is
            T/(T − T<sub>c</sub>) = 1.1/0.1.
          </p>
          <p>
            <b>Saturation.</b> Iron has 8.49 × 10<sup>28</sup> atoms per m³
            and about 2.22 μB per atom. That gives M<sub>s</sub> =
            1.75 × 10<sup>6</sup> A/m, or μ<sub>0</sub>M<sub>s</sub> =
            2.20 T, close to the measured value.
          </p>
          <p>
            <b>Domains.</b> A bar with every spin parallel makes a large
            field outside itself, which costs energy. It lowers that energy
            by splitting into <b>domains</b>, regions each magnetised fully
            but in different directions, separated by thin walls. An
            ordinary iron nail is a ferromagnet with its domains cancelling.
          </p>
          <p>
            <b>Hysteresis.</b> A field grows the domains that point along it
            by moving walls. Walls stick on defects, so when the field is
            removed some magnetisation stays: the <b>remanence</b>. Removing
            it takes a reverse field, the <b>coercive field</b>. Plot M
            against B up and down and you get a loop. Soft magnets (small
            loop) suit transformers; hard magnets (wide loop) store data and
            make permanent magnets.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="order"
            label="Four ferromagnets on one curve"
            caption="The mean-field magnetisation m against T/Tc, with iron, cobalt, nickel and gadolinium placed on it at the chosen temperature. At 300 K iron and cobalt sit at almost 1, nickel at 0.965, and gadolinium is past its Tc of 292 K, at zero. At 1,000 K only cobalt is still strongly ordered."
          >
            <MgOrder />
          </Figure>
          <Trap
            claim="A piece of iron that does not attract a paper clip is not ferromagnetic."
            truth="Every domain in it is magnetised to about 2.2 T. The domains point different ways and cancel. A field aligns them, which is why the nail is attracted to a magnet."
          />
        </Rail>
        </Split>

        <Split lean>
        <Worked
          title="Curie-Weiss near iron's Tc"
          question="Iron at 1.1 Tc = 1147 K sits in 1 T. Compare its mean-field magnetisation with free spins at the same temperature."
          steps={[
            { do: 'Free spins: tanh(0.672 / 1147) = 5.85 × 10⁻⁴.', why: 'Part 02 with x = μB B/kT.' },
            { do: 'Mean field with Tc = 1043 K: m = 0.00644.', why: 'Solve m = tanh(x + (Tc/T) m).' },
            { do: 'Ratio 11.0 = 1.1/(1.1 − 1).', why: 'Curie-Weiss: T/(T − Tc).' },
          ]}
          answer={<p>Exchange multiplies the response by 11. Measured susceptibilities above Tc follow Curie-Weiss well; the mean-field magnetisation just below Tc does not, which is the limit of the approximation.</p>}
        />

        <Rail>
          <Takeaway>
            Tc sets each material on the same curve. Above Tc, χ = C/(T −
            Tc). Below, domains cancel the magnetisation until a field moves
            the walls, and pinned walls give hysteresis.
          </Takeaway>
          <RealWorld title="Magnets in the lab">
            Soft iron and mu-metal shield qubits and atom traps from stray
            fields; hard magnets set the bias field of many atomic sensors.
            Magnetometry with spins in diamond is in <LessonLink id="sensors_in_the_field" />.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Mean field says m ≈ √(3(1 − T/Tc)) just below Tc. Measured magnetisations near Tc fall faster than mean field predicts, closer to (1 − T/Tc) to the power one third. Which is more abrupt near Tc?"
          answer="The one third power. For 1 − T/Tc = 0.001 the square root gives 0.032 (times √3, 0.055), and the cube root gives 0.1. A smaller power rises more steeply away from zero, so the real curve drops more abruptly at Tc. Mean field misses this because it ignores fluctuations."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-hall') && (
      <Part
        id="part-hall"
        index={6}
        eyebrow="The Hall effect"
        title="Counting carriers, and telling electrons from holes"
        lede="A field across a current pushes the carriers to one side. The voltage that builds up counts them and gives their sign."
      >
        <Split>
        <Prose>
          <p>
            Send a current I along a bar of thickness t, with a field B at
            right angles to it. Each carrier of charge q drifting at speed v
            feels a sideways force qvB. Carriers pile up on one edge until
            the charge there makes a sideways electric field E that balances
            the force: qE = qvB.
          </p>
          <p>
            The current density is j = nqv, so E = jB/(nq). Across the bar
            that becomes the <b>Hall voltage</b>
          </p>
          <MathText value="V_H \;=\; \frac{IB}{nqt}, \qquad R_H = \frac{1}{nq}." display />
          <p>
            Two things come out. The size gives the carrier density n. The
            sign gives the sign of q: in Fig. 6 the force pushes electrons
            and holes to the same edge, so that edge charges negative for
            electrons and positive for holes. Holes, the missing electrons at
            the top of a nearly full band (<LessonLink id="band_theory" />),
            give a positive Hall coefficient.
          </p>
          <p>
            A copper film 0.1 mm thick carrying 1 A in 1 T gives only
            −0.737 µV, because copper has 8.47 × 10<sup>28</sup> carriers per
            m³ and each moves very slowly. A silicon plate doped to
            10<sup>22</sup> per m³, 1 µm thick, gives −62.4 mV from a
            thousandth of the current and a tenth of the field. Fewer
            carriers must drift faster to carry a current, so they feel more
            force. That is why Hall sensors are semiconductors.
          </p>
          <p>
            In a thin sheet the thickness drops out: the Hall resistance
            V<sub>H</sub>/I is B/(n<sub>s</sub>e), with n<sub>s</sub> per
            m². A sheet of 3 × 10<sup>15</sup> per m² in 1 T gives 2081 Ω.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="hall"
            label="A Hall bar"
            caption="Current runs to the right and B points out of the page. The magnetic force pushes carriers of either sign toward the lower edge, so the lower edge charges negative for electrons and positive for holes. VH is the lower edge minus the upper. Choose the sample: the copper film gives −0.737 µV at 1 T; the silicon plate gives −62.4 mV at 0.1 T. Switch to holes and the sign flips."
          >
            <MgHall />
          </Figure>
          <Takeaway>
            VH = IB/(nqt). Its size gives n, its sign the charge of the
            carriers. Few carriers give a large voltage.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="A carrier density from a Hall measurement"
          question="A semiconductor film 1 µm thick carries 1 mA in 0.5 T and shows a Hall voltage of +31.2 mV. Find n and the carrier type."
          steps={[
            { do: 'n = IB/(e t VH) = 10⁻³ × 0.5 / (1.602 × 10⁻¹⁹ × 10⁻⁶ × 0.0312).', why: 'Rearrange VH = IB/(net).' },
            { do: 'n = 1.00 × 10²³ per m³.', why: 'Ten times the plate in Fig. 6, so a tenth of its voltage per unit current and field.' },
            { do: 'The sign is positive: holes.', why: 'With the convention of Fig. 6.' },
          ]}
          answer={<p>n = 1.00 × 10²³ per m³, p-type. This is how a semiconductor wafer&apos;s doping is checked.</p>}
        />

        <Split lean>
        <SelfCheck
          question="Cool a clean two-dimensional sheet to a few kelvin in several tesla and its Hall resistance stops rising smoothly with B. It sticks on plateaus at 25,813 Ω divided by a whole number. What is 25,813 Ω?"
          answer="h/e², the von Klitzing constant. The plateaus are the quantum Hall effect, which is a topological effect: the whole number is a topological invariant of the electron states. It is the subject of Topological Matter in this course."
        />
        <Rail>
          <RealWorld title="Hall sensors everywhere">
            A phone&apos;s compass, the current sensors in electric cars and
            the field probes inside cryostats are Hall plates. The quantised
            version defines the ohm.
          </RealWorld>
        </Rail>
        </Split>
      </Part>
      )}

      {/* 07 */}
      {show('part-mr') && (
      <Part
        id="part-mr"
        index={7}
        eyebrow="Magnetoresistance"
        title="When a field changes the resistance"
        lede="With one kind of carrier, a field changes the Hall voltage and nothing else. Two kinds of carrier, or magnetic layers, make the resistance itself depend on B."
      >
        <Split>
        <Prose>
          <p>
            <b>Magnetoresistance</b> (MR) is the fractional change of
            resistance in a field, (ρ(B) − ρ(0))/ρ(0).
          </p>
          <p>
            <b>One band: none.</b> In part 06 the Hall field exactly cancels
            the magnetic force on the carriers. They then travel straight
            along the bar as if there were no field, and the resistance does
            not change. In the Drude model the MR of a single band is
            exactly zero.
          </p>
          <p>
            <b>Two bands: yes.</b> Suppose a metal has electrons and holes.
            One Hall field cannot balance both, because the force pushes
            them the same way. Each kind is deflected sideways, and the
            sideways motion carries no current along the bar. The resistance
            rises. Adding the two conductivities and inverting gives, for
            equal numbers of electrons and holes of the same mobility μ
            (<b>compensated</b>),
          </p>
          <MathText value="\frac{\Delta\rho}{\rho} \;=\; (\mu B)^2," display />
          <p>
            which never stops growing. With μ = 1 m²/(V s), MR is 100% at
            1 T, 400% at 2 T, 2500% at 5 T. With half as many holes the rise
            is 80.0% at 1 T and 246% at 2 T, and it levels off at 800%.
            Semimetals such as bismuth, nearly compensated with very mobile
            carriers, show huge MR.
          </p>
          <p>
            <b>GMR and TMR.</b> Two magnetic layers separated by a thin
            spacer resist more when their magnetisations are opposite than
            when they are parallel, because electrons of one spin pass one
            layer more easily than the other. Through a metal spacer this is
            <b> giant magnetoresistance</b> (GMR). Through a thin insulator
            the electrons tunnel, giving <b>tunnelling magnetoresistance</b>
            (TMR). Jullière&apos;s model gives TMR = 2P²/(1 − P²) for two
            layers of spin polarisation P: P = 0.5 gives 66.7%.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="mr"
            label="Magnetoresistance of two bands"
            caption="Fractional resistance change against B, for carriers of mobility 1 m²/(V s). One band (flat at zero): the Hall field cancels the force. Compensated, equal electrons and holes: (μB)², 100% at 1 T. Half as many holes: 80.0% at 1 T, levelling off near 800%. Choose a set of carriers and a field to read the value."
          >
            <MgMagnetoresistance />
          </Figure>
          <Takeaway>
            One band: no MR. Electrons and holes: MR, which for a compensated
            metal is (μB)². Magnetic layers: GMR and TMR, which read data.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="A tunnel junction for a memory cell"
          question="Two electrodes each have spin polarisation P = 0.7. What TMR does Jullière's model predict?"
          steps={[
            { do: 'P² = 0.49.', why: 'Both electrodes the same.' },
            { do: 'TMR = 2 × 0.49 / (1 − 0.49) = 1.92, or 192%.', why: 'Jullière: 2P1P2/(1 − P1P2).' },
          ]}
          answer={<p>About 192%: the junction resists almost three times as much when its layers are opposite. A bit is stored by which way the free layer points; reading the resistance reads the bit. That is magnetic RAM.</p>}
        />

        <SelfCheck
          question="A one-band metal shows no magnetoresistance in the Drude model, yet copper's resistance rises slightly in a field. What does that tell you?"
          answer="That copper is not a single simple band. Its Fermi surface is not a sphere, so carriers on different parts of it move differently, which acts like more than one kind of carrier."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-magneto-optics') && (
      <Part
        id="part-magneto-optics"
        index={8}
        eyebrow="Faraday and Kerr"
        title="Magnetism seen by light"
        lede="A field or a magnetisation turns the polarisation of light. Passing through, that is the Faraday effect; reflecting, the Kerr effect."
      >
        <Split>
        <Prose>
          <p>
            Linearly polarised light is an equal mix of left and right
            circular light. In a magnetised material the two circular parts
            travel at slightly different speeds. When they recombine, the
            polarisation has turned by an angle θ. This is the
            <b> Faraday effect</b>. For light travelling a length L along a
            field B,
          </p>
          <MathText value="\theta \;=\; V B L," display />
          <p>
            where V is the <b>Verdet constant</b> of the material. Terbium
            gallium garnet (TGG) has |V| ≈ 134 rad/(T m) at 633 nm and about
            40 rad/(T m) at 1064 nm.
          </p>
          <p>
            The key property: the sense of rotation is fixed by B, not by
            the way the light travels. Light sent back through the material
            turns further in the same sense; it does not unwind. This makes
            a <b>Faraday isolator</b>, a one-way valve for light. A polariser
            at 0°, a rotator set to 45°, and a polariser at 45° pass light
            forward. Reflected light comes back through the rotator, turns
            another 45°, and meets the first polariser at 90°, where it is
            blocked. Lasers in every optics lab sit behind one, because
            light reflected back into a laser makes it unstable.
          </p>
          <p>
            For 45° in 1 T at 1064 nm, TGG needs L = 19.6 mm. A rotator off
            by δ lets sin²(2δ) of the reflection back: δ = 1° gives
            1.22 × 10<sup>−3</sup>, an isolation of 29.1 dB.
          </p>
          <p>
            <b>Kerr effect.</b> Light reflected from a magnetised surface is
            turned too, by the <b>Kerr rotation</b> θ<sub>K</sub>, typically
            a small fraction of a degree. Flipping the magnetisation flips
            θ<sub>K</sub>. Set an analyser a small angle ε from extinction
            and the brightness changes by a fraction
            sin 2ε sin 2θ<sub>K</sub> / (1 − cos 2ε cos 2θ<sub>K</sub>),
            about 2θ<sub>K</sub>/ε. With θ<sub>K</sub> = 0.1° and ε = 2°
            that is 9.97%: domains show as light and dark in a Kerr
            microscope.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="isolator"
            label="A Faraday isolator"
            caption="Top row, forward: light leaves the 0° polariser, the rotator turns it by 45° + δ, and the 45° polariser passes cos²δ of it. Bottom row, back: reflected light enters at 45°, the rotator turns it the same way again, and it returns at 90° + 2δ, where the 0° polariser passes sin²(2δ). Move the error δ: 0° blocks everything, 1° gives 29.1 dB, 5° only 15.2 dB."
          >
            <MgIsolator />
          </Figure>
          <Takeaway>
            Faraday: θ = VBL, with a sense set by B, so a 45° rotator between
            polarisers is an isolator. Kerr: the same turn on reflection,
            small but enough to image domains.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="Sizing a rotator"
          question="How long must a TGG rod be for 45° at 633 nm in 0.5 T, with |V| = 134 rad/(T m)?"
          steps={[
            { do: '45° = π/4 = 0.785 rad.', why: 'The isolator angle.' },
            { do: 'L = 0.785 / (134 × 0.5) = 0.0117 m.', why: 'Rearrange θ = VBL.' },
          ]}
          answer={<p>11.7 mm. At 1064 nm the Verdet constant is about a third as large, so the same rod and magnet would need to be 39.3 mm long. Isolators are built for one wavelength.</p>}
        />

        <SelfCheck
          question="An optically active sugar solution also rotates polarisation. Why does it not make an isolator?"
          answer="Its rotation follows the direction of travel. Light going back through it unwinds the turn, so reflected light returns at 0° and passes the first polariser. Only a rotation fixed by B, which does not reverse with the light, is non-reciprocal."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-hubbard') && (
      <Part
        id="part-hubbard"
        index={9}
        eyebrow="Correlated electrons"
        title="The Hubbard model, solved for two electrons"
        lede="Band theory lets electrons pass through each other. The Hubbard model adds the cost of two electrons on one atom, and the smallest case can be solved by hand."
      >
        <Split>
        <Prose>
          <p>
            Electrons are <b>correlated</b> when where one electron is
            depends on where the others are. Band theory ignores this: each
            electron moves in an average potential. That fails when the
            repulsion between two electrons on the same atom is large, as in
            the narrow d bands of many transition metal oxides.
          </p>
          <p>
            The <b>Hubbard model</b> keeps only two things. An electron hops
            to a neighbouring site with amplitude t, which on its own makes
            the tight-binding band of <LessonLink id="band_theory" />. Two
            electrons on the same site, necessarily of opposite spin, cost an
            energy U.
          </p>
          <p>
            Take two sites and two electrons. There are six states. The
            three triplet states have one electron per site with parallel
            spins; the Pauli principle forbids hopping, so they sit at
            energy 0. In the singlet sector a <b>covalent</b> state (one
            electron per site) mixes with an <b>ionic</b> state (both on one
            site) through hopping, 2t between them:
          </p>
          <MathText value="H_{\text{singlet}} = \begin{pmatrix} 0 & -2t \\ -2t & U \end{pmatrix}, \qquad E_{\pm} = \frac{U \pm \sqrt{U^2 + 16t^2}}{2}." display />
          <p>
            The sixth state, the other ionic combination, stays at U. The
            lowest singlet, E<sub>−</sub>, is always below the triplet. The
            gap between them is an exchange J = −E<sub>−</sub>, and the
            singlet is lower, so the coupling is antiferromagnetic. For
            U much larger than t,
          </p>
          <MathText value="J \;\approx\; \frac{4t^2}{U}." display />
          <p>
            This is <b>superexchange</b>. In words: a spin can hop onto its
            neighbour for a moment, at energy cost U, and hop back, but only
            if the neighbour&apos;s spin is opposite. Parallel spins cannot,
            so antiparallel spins gain energy.
          </p>
          <p>
            With t = 1 eV: U = 0 gives J = 2 eV and both electrons share a
            site half the time, as uncorrelated electrons would. U = 10 eV
            gives J = 0.385 eV, close to 4t²/U = 0.400 eV, and both on one
            site only 3.6% of the time. Repulsion has pinned one electron to
            each site.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="dimer"
            label="Two electrons on two sites"
            caption="The six levels against U/t with t = 1 eV: the triplet at 0 (three states), the ionic state rising as U (dashed), the upper singlet, and the lowest singlet (blue). The cyan bar is the exchange J, triplet minus lowest singlet. Move U/t: at 0, J = 2.000 eV; at 10, J = 0.385 eV against 4t²/U = 0.400 eV, and the share with both electrons on one site has fallen from 0.500 to 0.036."
          >
            <MgDimer />
          </Figure>
          <Takeaway>
            Hubbard: hopping t, on-site cost U. Two sites: the singlet lies J
            below the triplet, with J → 4t²/U for large U. Strong repulsion
            pins one electron per site and makes neighbours antiparallel.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="The dimer at U = 4t"
          question="With t = 1 eV and U = 4 eV, find the lowest singlet, J, and how good the 4t²/U estimate is."
          steps={[
            { do: '√(U² + 16t²) = √(16 + 16) = 5.657.', why: 'The square root in E±.' },
            { do: 'E− = (4 − 5.657)/2 = −0.828 eV, so J = 0.828 eV.', why: 'The triplet is at 0.' },
            { do: '4t²/U = 1.000 eV, 21% too high.', why: 'The large-U formula needs U much larger than t.' },
          ]}
          answer={<p>J = 0.828 eV. At U = 10t the estimate is 4% high, at 20t only 1%. Superexchange is the large-U limit of an exact answer.</p>}
        />

        <SelfCheck
          question="Set U = 0. Why is the ground state energy −2t, and what share of the time are both electrons on one site?"
          answer="With no repulsion each electron sits in the bonding orbital of energy −t, and two of them (opposite spins) give −2t. Each electron is on either site with probability one half independently, so both share a site half the time: 0.5."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-mott') && (
      <Part
        id="part-mott"
        index={10}
        eyebrow="The Mott insulator"
        title="When band theory's metal is an insulator"
        lede="A crystal with one electron per atom has a half-filled band, which band theory calls a metal. Strong repulsion makes it an insulator instead."
      >
        <Split>
        <Prose>
          <p>
            Put the Hubbard model on a whole lattice with one electron per
            site, <b>half filling</b>. Hopping alone gives a band of width W
            (2zt for z neighbours), half full: a metal.
          </p>
          <p>
            Now let U be large. Moving an electron means putting it on a
            site that already has one, which costs U. The states for adding
            an electron split into two bands: one for adding to an empty
            site, and one U higher for adding to an occupied site. Each is
            about W wide. When U is larger than W a gap of about U − W opens
            between them. The lower band is exactly full, and the solid is
            an insulator, a <b>Mott insulator</b>.
          </p>
          <p>
            Its insulating gap has nothing to do with the lattice period. It
            comes from the repulsion between electrons. Band theory cannot
            give it, because band theory has no U. The electrons left on
            each site keep their spins, and superexchange from part 09
            orders them antiparallel, so most Mott insulators are
            antiferromagnets.
          </p>
          <p>
            Examples: nickel oxide has a partly filled d band, so simple band
            theory says metal, yet it is a transparent insulator with a gap
            of several electronvolts. The copper oxide layers of the
            high-temperature superconductors are antiferromagnetic insulators
            of this kind; removing a few electrons from them gives
            superconductivity, which <LessonLink id="superconductivity" />{' '}
            introduces.
          </p>
          <p>
            Correlated systems are hard to compute, because their states are
            strongly entangled. One answer is to build the model: atoms in an
            optical lattice hop between sites and repel on a site, a
            Hubbard model you can tune and image site by site. That is
            quantum simulation, a use of the trapped atoms of{' '}
            <LessonLink id="trapped_ions_and_atoms" />.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="mott"
            label="Band picture against Mott picture"
            caption="At one electron per site. Left: band theory, one band of width W, half full, a metal. Right: with repulsion U, the band splits into a filled lower band and an empty upper band U higher. Move U/W. Below 1 the two overlap and the solid stays a metal. At 1.5 a gap of 0.50 W opens: a Mott insulator."
          >
            <MgMott />
          </Figure>
          <Takeaway>
            Half filling plus U larger than W: a gap of about U − W from
            repulsion alone. That is a Mott insulator, usually an
            antiferromagnet.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="Metal or Mott insulator?"
          question="A square lattice (z = 4) has t = 0.4 eV and U = 4 eV at half filling. Band theory or Mott?"
          steps={[
            { do: 'W = 2zt = 2 × 4 × 0.4 = 3.2 eV.', why: 'The tight-binding bandwidth.' },
            { do: 'U − W = 4 − 3.2 = 0.8 eV > 0.', why: 'The two Hubbard bands do not overlap.' },
          ]}
          answer={<p>A Mott insulator with a gap of roughly 0.8 eV. The estimate is rough near U ≈ W, where the transition itself happens, but far from it the answer is clear.</p>}
        />

        <SelfCheck
          question="The same lattice is doped so that it has 0.9 electrons per site. Why might it conduct, although U is unchanged?"
          answer="Now one site in ten is empty. An electron can hop onto an empty site without paying U, so charge can move. The Mott gap protects only exact half filling."
        />
      </Part>
      )}

      {/* 11 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={11}
        eyebrow="The lesson on one page"
        title="What the lesson showed, and what each claim rests on"
        lede="Ten claims, each next to the number or figure that supports it."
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
            Magnetism is exchange, which is electric repulsion shaped by the
            Pauli principle. Mean field turns it into Tc. Hall, MR and
            magneto-optics read carriers and moments. When repulsion beats
            hopping, electrons localise: the Mott insulator.
          </Takeaway>

          <SelfCheck
            question="A material has a positive Hall coefficient, a large magnetoresistance and no spontaneous magnetisation at 300 K. What can you say about its carriers?"
            answer="Holes dominate the Hall sign, but a large MR needs more than one kind of carrier, so electrons are present too, nearly compensating the holes. No spontaneous magnetisation only says it is not a ferromagnet at 300 K."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has five benches: the magnetisation of a paramagnet and a mean-field ferromagnet, a Hall bar, two-band magnetoresistance, a Faraday isolator and the two-site Hubbard model. The next lesson in the course is <LessonLink id="superconductivity" />, where electrons pair instead of repelling.</>}
        settled={[
          'Compute a Zeeman splitting and compare it with kT.',
          'Find M/Ms of a paramagnet and estimate Pauli paramagnetism.',
          'Explain exchange and the sign of J.',
          'Solve the mean-field equation and use Curie-Weiss.',
          'Get n and the carrier sign from a Hall voltage.',
          'Say when magnetoresistance appears; estimate TMR.',
          'Size a Faraday isolator and a Kerr signal.',
          'Solve the Hubbard dimer, derive 4t²/U and recognise a Mott insulator.',
        ]}
        deferred={[
          {
            k: 'Later in this course',
            v: <>Paired electrons and the Josephson junction in <LessonLink id="superconductivity" />; the quantum Hall effect and Chern numbers in <LessonLink id="topological_matter" />.</>,
          },
          {
            k: 'See also',
            v: <>The Drude model and the free electron gas in <LessonLink id="electrons_in_solids" /> (Solid State Physics elective). Spin magnetometry in <LessonLink id="diamond_and_spin_qubits" /> and <LessonLink id="sensors_in_the_field" />. Polarisers and wave plates in <LessonLink id="optical_bench" />.</>,
          },
          {
            k: 'Further reading',
            v: 'S. Blundell, Magnetism in Condensed Matter (Oxford, 2001): isolated magnetic moments, interactions, order and magnetic structures, competing interactions and low dimensionality. C. Kittel, Introduction to Solid State Physics: the chapters on diamagnetism and paramagnetism, ferromagnetism and antiferromagnetism, and the Hall effect. M. P. Marder, Condensed Matter Physics, 2nd ed. (Wiley, 2010): magnetism and electrons in strong interaction. J. Hubbard, Proc. R. Soc. Lond. A 276, 238 (1963). M. Jullière, Phys. Lett. A 54, 225 (1975).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
