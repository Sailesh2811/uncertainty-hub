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
import SupMeissner from './figures/SupMeissner.jsx'
import SupLondon from './figures/SupLondon.jsx'
import SupGap from './figures/SupGap.jsx'
import SupDos from './figures/SupDos.jsx'
import SupTypes from './figures/SupTypes.jsx'
import SupVortex from './figures/SupVortex.jsx'
import SupRcsj from './figures/SupRcsj.jsx'
import SupSquid from './figures/SupSquid.jsx'
import './chapters.css'

/**
 * Superconductivity, the third lesson of QTM 09 Introduction to Quantum
 * Materials (AICTE: BCS, Ginzburg-Landau, DC and AC Josephson effects,
 * superconducting devices).
 *
 * Follows Tinkham, Introduction to Superconductivity (the London equations,
 * BCS theory, Ginzburg-Landau theory, the Josephson effect and the RCSJ
 * model), Annett, Superconductivity, Superfluids and Condensates, and Marder,
 * Condensed Matter Physics 2e.
 *
 *  - 01 zero resistance and the Meissner effect.
 *  - 02 the London equations and the penetration depth.
 *  - 03 Cooper pairs and the BCS gap, solved numerically.
 *  - 04 the density of states and tunnelling.
 *  - 05 Ginzburg-Landau: the order parameter, ξ, κ, type I and type II.
 *  - 06 flux quantisation and vortices.
 *  - 07 the Josephson effects, the RCSJ model and Shapiro steps.
 *  - 08 devices: the SQUID, the tunable transmon, kinetic inductance.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/materials/superconductivity.js, which reads
 * the junction and transmon closed forms from scMath.js and transmonMath.js
 * so this lesson and Superconducting Chip agree. The chapter test pins them.
 */

const FIGURES = ['meissner', 'london', 'gap', 'dos', 'types', 'vortex', 'rcsj', 'squid']

const RECORD = [
  { k: 'Assumes', v: <>Bands, the Fermi energy and gaps from <LessonLink id="band_theory" />, magnetic response from <LessonLink id="correlated_systems_and_magnetism" />, fermions and the Pauli principle from <LessonLink id="identical_particles" />, and tunnelling through a barrier from <LessonLink id="one_dimensional_potentials" />.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A superconductor has zero resistance and also expels a magnetic field, whatever order it was cooled and magnetised in. A perfect conductor would only freeze the field it had.', rests: 'The two orders give the same final state only for the superconductor (Fig. 1).' },
  { claim: 'A field decays inside over the London depth λ = √(m/μ0 ns e²), tens of nanometres.', rests: 'ns = 10²⁹ per m³ gives 16.8 nm; 50 nm in, 5.1% of the field is left (Fig. 2).' },
  { claim: 'Electrons bind in Cooper pairs and open a gap Δ at the Fermi energy, with Δ(0) = 1.764 kTc.', rests: 'The gap equation solved numerically: Δ(T)/Δ(0) = 0.957 at Tc/2 and 0.526 at 0.9 Tc. Aluminium: 179.4 µeV, 2Δ/h = 86.7 GHz (Fig. 3).' },
  { claim: 'The gap empties the density of states near EF and piles it at the edges; a tunnel junction reads it out.', rests: 'Ns/N0 = 2.400 at 1.1Δ; no NIS current below Δ/e; SIS onset 0.359 mV for aluminium (Fig. 4).' },
  { claim: 'Ginzburg-Landau has two lengths, ξ and λ. κ = λ/ξ below 1/√2 gives type I, above it type II.', rests: 'κ = 0.010 for aluminium, 0.446 for lead, 1.026 for niobium, 62.5 for NbTiN film (Fig. 5).' },
  { claim: 'Flux through a superconducting ring comes in quanta Φ0 = h/2e; a type II film holds a field as a lattice of vortices.', rests: 'Φ0 = 2.068 × 10⁻¹⁵ Wb. At 1 mT, 0.484 vortices per µm², 1.55 µm apart (Fig. 6).' },
  { claim: 'A junction carries I = Ic sin φ with no voltage, and a voltage V makes φ turn at 2eV/ħ: 483.6 GHz per mV.', rests: 'Overdamped RCSJ: V = Ic Rn √(i² − 1). Microwaves lock the voltage to steps of hf/2e, 20.68 µV at 10 GHz (Fig. 7).' },
  { claim: 'Two junctions in a loop make a SQUID whose critical current, and a transmon\'s frequency, are tuned by flux.', rests: 'f01 = 6.075 GHz at zero flux and 5.068 GHz at Φ0/4; at Φ0/2 an asymmetry d = 0.2 leaves 2.578 GHz (Fig. 8).' },
]

export default function SuperconductivityChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('superconductivity', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="superconductivity"
        title="Superconductivity"
        lede="Cool aluminium below 1.18 K and its resistance does not just get small: it vanishes, and a magnetic field is pushed out. Every superconducting qubit is built on this. This lesson explains it in steps: the London equations for the field, Cooper pairs and the BCS gap for the electrons, the Ginzburg-Landau order parameter for flux and vortices, and the Josephson junction, the one nonlinear element a superconducting circuit has."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Explain why the Meissner effect makes a superconductor more than a perfect conductor.</li>
            <li>Compute a London penetration depth and the field left at a depth.</li>
            <li>Get the BCS gap of a metal from its Tc, and say how it falls with temperature.</li>
            <li>Read the gap from the density of states and a tunnel junction&apos;s current.</li>
            <li>Classify a superconductor as type I or type II from κ = λ/ξ.</li>
            <li>Use the flux quantum to count vortices and size a SQUID loop.</li>
            <li>Apply the DC and AC Josephson relations and read an RCSJ current-voltage curve.</li>
            <li>Tune a transmon with a SQUID, and estimate a kinetic inductance.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-meissner') && (
      <Part
        id="part-meissner"
        index={1}
        eyebrow="Zero resistance"
        title="No resistance, and a field pushed out"
        lede="Below a critical temperature some metals lose all resistance. They also do something a perfect conductor would not: they expel a magnetic field."
      >
        <Split>
        <Prose>
          <p>
            In 1911 Heike Kamerlingh Onnes cooled mercury in liquid helium and
            found its resistance fell to zero near 4.2 K. The temperature
            where this happens is the <b>critical temperature</b>{' '}
            T<sub>c</sub>. For the metals used in quantum chips it is
            1.18 K for aluminium, 7.19 K for lead and 9.25 K for niobium;
            films of niobium titanium nitride (NbTiN) reach about 14 K.
          </p>
          <p>
            The resistance is not just small. A current started in a
            superconducting ring keeps flowing with no battery, and
            experiments have watched such currents for years without seeing
            them decay.
          </p>
          <p>
            Zero resistance alone would make a <b>perfect conductor</b>. In a
            perfect conductor the electric field inside must be zero, and
            Faraday&apos;s law then says the magnetic field B inside cannot
            change. So a perfect conductor keeps whatever field it held at
            the moment it lost its resistance.
          </p>
          <p>
            In 1933 Walther Meissner and Robert Ochsenfeld found that a
            superconductor does more. Cooled in a field, it pushes the field
            out. This is the <b>Meissner effect</b>: inside a superconductor
            B = 0, however you got there. That makes the superconducting state
            a true phase of matter, fixed by temperature and field alone, like
            ice, and not a record of the sample&apos;s history.
          </p>
        </Prose>

        <Figure
          id="meissner"
          label="Two orders, two materials"
          caption="A long cylinder seen end on, with the field applied across it. Choose Perfect conductor and Cool, then apply field: no field gets in, because the inside cannot change. Now choose Apply field, then cool: the field was inside when the resistance vanished, so it stays. Choose Superconductor: both orders end with the field expelled and the lines bending round the sample. The expelled lines are drawn exactly, as flow round a cylinder."
        >
          <SupMeissner />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Perfect conductor or superconductor?"
          question="A sample is cooled below its transition in a field of 10 mT. Then the field is switched off. What field is left inside if the sample is a perfect conductor, and if it is a superconductor?"
          steps={[
            { do: 'Perfect conductor: while cooling, nothing forces the field out, so 10 mT is inside when the resistance vanishes.', why: 'Zero resistance only stops B from changing.' },
            { do: 'Switching the outside field off cannot change B inside either: currents start on the surface and hold 10 mT in.', why: 'Faraday: no electric field inside means B is frozen.' },
            { do: 'Superconductor: on cooling the field is expelled, so B = 0 inside, and it stays 0 when the outside field goes.', why: 'The Meissner state does not depend on history.' },
          ]}
          answer={<p>The perfect conductor ends holding 10 mT; the superconductor ends with none. The two can be told apart only by this kind of history experiment, and Meissner&apos;s showed which one nature makes.</p>}
        />

        <Rail>
          <Takeaway>
            Below T<sub>c</sub> the resistance is zero and B = 0 inside,
            whatever the order of cooling and field. The second fact makes
            superconductivity a phase, not just perfect conduction.
          </Takeaway>

          <Trap
            claim="A superconductor is a metal whose resistance has fallen to zero."
            truth="That would be a perfect conductor, which freezes whatever field it held. A superconductor also expels the field, which no amount of conductivity explains."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why does a magnet float above a superconductor but not above a very good copper plate at rest?"
          answer="The superconductor expels the magnet's field, so screening currents push back on the magnet for as long as it is there. Copper only resists a change of field: eddy currents oppose a moving magnet, then die away once it stops, so a magnet at rest sinks."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-london') && (
      <Part
        id="part-london"
        index={2}
        eyebrow="London depth"
        title="How far a field gets in"
        lede="Fritz and Heinz London (1935) wrote the field equations of the Meissner state. The field is not cut off at the surface; it dies away over a short length."
      >
        <Split>
        <Prose>
          <p>
            The Londons assumed a density n<sub>s</sub> of superconducting
            electrons that move with no friction. A magnetic field drives a
            screening current in them, and they wrote that current as
            proportional to the vector potential. Combined with
            Ampère&apos;s law this gives
          </p>
          <MathText value="\nabla^2 \mathbf B \;=\; \frac{\mathbf B}{\lambda^2}, \qquad \lambda \;=\; \sqrt{\frac{m}{\mu_0\, n_s e^2}}." display />
          <p>
            Near a flat surface the solution is
            B(x) = B<sub>0</sub> e<sup>−x/λ</sup>: the field falls by a
            factor e every λ. The length λ is the <b>London penetration
            depth</b>. The screening currents flow in the same thin layer.
          </p>
          <p>
            With n<sub>s</sub> = 10<sup>29</sup> per m³, about the electron
            density of a metal, λ = 16.8 nm. Measured values for clean metals
            are close: about 16 nm for aluminium, 37 nm for lead and 39 nm for
            niobium. Disordered films such as NbTiN have far fewer free
            carriers and λ of a few hundred nanometres.
          </p>
          <p>
            As T rises toward T<sub>c</sub>, fewer electrons are
            superconducting and λ grows. A good fit is the two-fluid form
            λ(T) = λ(0)/√(1 − t<sup>4</sup>) with t = T/T<sub>c</sub>: λ is
            only 1.033 times larger at T<sub>c</sub>/2, but 1.705 times larger
            at 0.9 T<sub>c</sub>, and it diverges at T<sub>c</sub>.
          </p>
        </Prose>

        <Figure
          id="london"
          label="The field inside"
          caption="B/B0 against depth below the surface. With niobium at T = 0, λ = 39.0 nm and 0.277 of the field is left 50 nm in (marker). Choose T = 0.9 Tc: λ grows to 66.5 nm and 0.472 is left. Aluminium screens fastest, with 0.044 left at 50 nm; an NbTiN film, λ = 250 nm, still has 0.819 there, so a thin film of it is mostly see-through to the field."
        >
          <SupLondon />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A penetration depth"
          question="Take ns = 10²⁹ per m³. Find λ, and the fraction of an applied field left 50 nm below the surface."
          steps={[
            { do: 'λ = √(m/(μ0 ns e²)) = √(9.109 × 10⁻³¹ / (1.257 × 10⁻⁶ × 10²⁹ × (1.602 × 10⁻¹⁹)²)).', why: 'The London formula with the free electron mass.' },
            { do: 'λ = 1.68 × 10⁻⁸ m = 16.8 nm.', why: 'A few dozen atomic spacings.' },
            { do: 'B/B0 = e to the power −50/16.8 = 0.051.', why: 'The field falls by e every λ.' },
          ]}
          answer={<p>λ = 16.8 nm, and 5.1% of the field is left 50 nm in. A sample much thicker than λ is field free inside; a film thinner than λ is not.</p>}
        />

        <Rail>
          <Takeaway>
            B decays inside as e<sup>−x/λ</sup> with
            λ = √(m/μ<sub>0</sub>n<sub>s</sub>e²), tens of nanometres in clean
            metals and growing without limit as T approaches T<sub>c</sub>.
          </Takeaway>

          <Trap
            claim="The field stops sharply at the surface of a superconductor."
            truth="It decays over λ. The screening currents need a layer to flow in, and that layer is where the field is."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="If the superconducting density ns falls to a quarter, what happens to λ?"
          answer="It doubles, because λ goes as one over the square root of ns. From 16.8 nm at 10²⁹ per m³ it becomes 33.6 nm at 2.5 × 10²⁸ per m³."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-bcs') && (
      <Part
        id="part-bcs"
        index={3}
        eyebrow="The BCS gap"
        title="Cooper pairs and the energy gap"
        lede="Bardeen, Cooper and Schrieffer (1957) explained where superconductivity comes from: electrons near the Fermi energy bind in pairs, and breaking a pair costs a fixed energy."
      >
        <Split>
        <Prose>
          <p>
            <b>An attraction.</b> Electrons repel. But a moving electron pulls
            the positive ions toward its path, and the slow ions leave a
            positive wake behind it that a second electron is drawn into. The
            net effect is a weak attraction mediated by lattice vibrations
            (<LessonLink id="band_theory" /> describes the Fermi sea it acts
            in). The clue was the <b>isotope effect</b>: heavier isotopes of
            the same metal have lower T<sub>c</sub>, so the ions take part.
          </p>
          <p>
            <b>Cooper pairs.</b> Leon Cooper showed in 1956 that with a filled
            Fermi sea any attraction, however weak, binds two electrons just
            above E<sub>F</sub> into a pair of opposite momenta and spins,
            written (k↑, −k↓). A pair is large: its size, the BCS coherence
            length ξ<sub>0</sub>, is about 1600 nm in aluminium, so each pair
            overlaps a great many others.
          </p>
          <p>
            <b>The gap.</b> In the BCS ground state all the electrons near
            E<sub>F</sub> are paired. An excitation, a <b>quasiparticle</b>,{' '}
            has energy E = √(ξ² + Δ²), where ξ is the electron&apos;s energy
            measured from E<sub>F</sub>. Even at ξ = 0 it costs Δ, the
            <b> energy gap</b>. Δ is fixed by the gap equation
          </p>
          <MathText value="1 \;=\; N_0 V \int_0^{\hbar\omega_D} \frac{\tanh\!\big(E/2kT\big)}{E}\, d\xi, \qquad E = \sqrt{\xi^2 + \Delta^2}," display />
          <p>
            with N<sub>0</sub> the density of states at E<sub>F</sub>, V the
            attraction and ħω<sub>D</sub> the phonon energy that limits it.
            Setting Δ = 0 gives T<sub>c</sub>; setting T = 0 gives Δ(0). Their
            ratio does not depend on V:
          </p>
          <MathText value="\Delta(0) \;=\; \pi e^{-\gamma}\, kT_c \;=\; 1.764\, kT_c." display />
          <p>
            The lab solves the equation numerically at each T. The gap stays
            near Δ(0) at low temperature (0.957 of it at T<sub>c</sub>/2),
            then falls steeply as √(1 − T/T<sub>c</sub>) near T<sub>c</sub>
            (0.526 at 0.9 T<sub>c</sub>).
          </p>
        </Prose>

        <Figure
          id="gap"
          label="The gap against temperature"
          caption="Δ(T)/Δ(0) from the BCS gap equation, solved numerically. One curve serves every weak-coupling superconductor; the material sets only the scale. Aluminium: Δ(0) = 179.4 µeV, and photons above 2Δ/h = 86.7 GHz can break pairs. Niobium: 1406.0 µeV and 679.9 GHz. An NbTiN film with Tc = 14 K: 2128.0 µeV and 1029.1 GHz. Slide T/Tc to 0.5 and then 0.9 to read 0.957 and 0.526."
        >
          <SupGap />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Aluminium's gap, and why a qubit chip is cold enough"
          question="Aluminium has Tc = 1.18 K. Find Δ(0), the pair-breaking frequency 2Δ/h, and the Boltzmann factor for one quasiparticle at 20 mK."
          steps={[
            { do: 'Δ(0) = 1.764 × 8.617 × 10⁻⁵ eV/K × 1.18 K = 179.4 µeV.', why: 'The BCS ratio times kTc.' },
            { do: '2Δ/h = 86.7 GHz.', why: 'Photons above it carry enough energy to break a pair.' },
            { do: 'At 20 mK, kT = 1.72 µeV, so Δ/kT = 104.1 and e to the −104.1 is 6.4 × 10⁻⁴⁶.', why: 'The chance a thermal kick creates a quasiparticle.' },
          ]}
          answer={<p>Δ = 179.4 µeV and 86.7 GHz. In equilibrium at 20 mK there should be essentially no quasiparticles at all. Real qubit chips measure far more, from stray infrared light and ionising radiation, which is why their packages are light-tight.</p>}
        />

        <Rail>
          <Takeaway>
            Electrons pair through the lattice, and breaking a pair costs at
            least Δ. In BCS, Δ(0) = 1.764 kT<sub>c</sub>, and Δ(T) falls to
            zero at T<sub>c</sub>.
          </Takeaway>

          <Trap
            claim="Cooper pairs are tiny bound molecules of two electrons."
            truth="A pair in aluminium is about 1600 nm across, thousands of atomic spacings, and overlaps a great many other pairs. The pairing is a property of the whole condensate."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Niobium has Tc = 9.25 K. What gap does BCS predict, and what does it mean that the measured gap is a little larger?"
          answer="1.764 × 8.617 × 10⁻⁵ × 9.25 = 1.406 meV. Measured values are about 1.5 meV, a ratio near 1.9. Niobium is a strong-coupling superconductor, where the attraction is not weak and the universal BCS ratio is only approximate."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-tunnelling') && (
      <Part
        id="part-tunnelling"
        index={4}
        eyebrow="Tunnelling"
        title="Where the states went, and how to see the gap"
        lede="The gap removes states near the Fermi energy and piles them at its edges. A tunnel junction measures that directly."
      >
        <Split>
        <Prose>
          <p>
            Pairing does not destroy states; it moves them. The density of
            quasiparticle states, over the normal one N<sub>0</sub>, is
          </p>
          <MathText value="\frac{N_s(E)}{N_0} \;=\; \frac{|E|}{\sqrt{E^2 - \Delta^2}} \quad (|E| > \Delta), \qquad 0 \;\;\text{inside the gap.}" display />
          <p>
            Every state that was inside the gap now sits just above it, so
            N<sub>s</sub> rises sharply at E = Δ. Far above the gap it returns
            to N<sub>0</sub>.
          </p>
          <p>
            Ivar Giaever (1960) measured this with a <b>tunnel
            junction</b>: two metals separated by an oxide a few nanometres
            thick, through which electrons tunnel (as in{' '}
            <LessonLink id="one_dimensional_potentials" />). If one metal is
            normal and the other superconducting (an NIS junction), an
            electron crossing at bias V needs an empty state at energy eV in
            the superconductor. Below eV = Δ there is none, so no current
            flows. Above it, at T = 0,
          </p>
          <MathText value="I \;=\; \frac{1}{eR_n}\sqrt{(eV)^2 - \Delta^2}," display />
          <p>
            where R<sub>n</sub> is the junction&apos;s normal resistance. The
            slope dI/dV is proportional to N<sub>s</sub>(eV): tunnelling reads
            the density of states. With superconductors on both sides (an SIS
            junction) the current jumps on at eV = 2Δ: 0.359 mV for
            aluminium and 2.812 mV for niobium by BCS.
          </p>
        </Prose>

        <Figure
          id="dos"
          label="The density of states and an NIS junction"
          caption="Left: Ns/N0 against E/Δ, zero in the gap and rising sharply at its edge; the dashed line is the normal metal. Right: the NIS current at T = 0 in units of Δ/(eRn), zero until eV = Δ, then approaching the dashed ohmic line from below. Slide to 1.1: Ns/N0 = 2.400. Slide to 2.0: Ns/N0 = 1.155 and the current is 1.732, 87% of the ohmic value of 2."
        >
          <SupDos />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Reading the pile-up"
          question="At E = 1.1Δ and at E = 2Δ, how many times the normal density of states does a superconductor have?"
          steps={[
            { do: 'At 1.1Δ: 1.1/√(1.21 − 1) = 1.1/0.458 = 2.400.', why: 'The states pushed out of the gap crowd just above it.' },
            { do: 'At 2Δ: 2/√3 = 1.155.', why: 'Far above the gap the superconductor looks almost normal.' },
          ]}
          answer={<p>2.400 and 1.155. A tunnel junction at bias 1.1Δ/e conducts 2.4 times better than the same junction in the normal state.</p>}
        />

        <Rail>
          <Takeaway>
            N<sub>s</sub>/N<sub>0</sub> = |E|/√(E² − Δ²) outside the gap and 0
            inside. An NIS junction passes no current below Δ/e; an SIS
            junction switches on at 2Δ/e.
          </Takeaway>

          <RealWorld title="Gap detectors">
            The sharp SIS onset makes a sensitive mixer: radio telescopes use
            SIS junctions to detect millimetre waves. The same physics, a pair
            broken by a photon, is how kinetic inductance detectors and
            superconducting nanowire detectors count light
            (<LessonLink id="quantum_photodetection" />).
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="An aluminium SIS junction is biased at 0.2 mV and cooled to 20 mK. Roughly how much current flows, compared with the normal state?"
          answer="Almost none. The onset is at 2Δ/e = 0.359 mV, so at 0.2 mV no pair can be broken and there are essentially no thermal quasiparticles to carry current. Only the Josephson current of part 07 and leakage remain."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-ginzburg-landau') && (
      <Part
        id="part-ginzburg-landau"
        index={5}
        eyebrow="Ginzburg-Landau"
        title="One complex number for the whole condensate"
        lede="Vitaly Ginzburg and Lev Landau (1950) described a superconductor by an order parameter ψ, without knowing about pairs. Their theory explains where field and condensate meet."
      >
        <Split>
        <Prose>
          <p>
            The <b>order parameter</b> ψ(r) is a complex number at each point.
            Its size gives the density of pairs, |ψ|² = n<sub>s</sub>, and its
            phase is shared by the whole condensate. Ginzburg and Landau wrote
            the free energy near T<sub>c</sub> as
          </p>
          <MathText value="F \;=\; \int \Big[\, \alpha|\psi|^2 + \tfrac{\beta}{2}|\psi|^4 + \tfrac{1}{2m^*}\big|(-i\hbar\nabla - 2e\mathbf A)\psi\big|^2 + \tfrac{B^2}{2\mu_0} \Big]\, dV." display />
          <p>
            Above T<sub>c</sub>, α &gt; 0 and the minimum is ψ = 0. Below it,
            α &lt; 0 and the minimum is |ψ|² = −α/β: the superconducting
            state. The charge 2e in the gradient term is the pair&apos;s
            charge, found later from BCS.
          </p>
          <p>
            The theory has two lengths. The <b>coherence length</b> ξ is how
            quickly |ψ| can change: at a boundary with normal metal it rises
            as tanh(x/√2ξ). The penetration depth λ is how quickly B can
            change. Their ratio is the <b>Ginzburg-Landau parameter</b>
            κ = λ/ξ.
          </p>
          <p>
            κ decides what happens at a boundary between normal and
            superconducting regions. If κ &lt; 1/√2 = 0.707, the boundary
            costs energy, so the material keeps the field out entirely until
            the whole sample turns normal: <b>type I</b>. If κ &gt; 0.707,
            the boundary saves energy, so above a lower critical field the
            material lets field in through many thin normal channels, and stays
            superconducting up to an upper critical field
            B<sub>c2</sub> = Φ<sub>0</sub>/(2πξ²): <b>type II</b> (Alexei
            Abrikosov, 1957).
          </p>
          <p>
            With the table values, aluminium has κ = 0.010 and lead 0.446:
            type I. Niobium has κ = 1.026 and an NbTiN film 62.5: type II.
            The table uses the clean-metal ξ<sub>0</sub> and λ, so κ here is a
            guide; careful values use the lengths at the temperature of
            interest and correct for disorder.
          </p>
        </Prose>

        <Figure
          id="types"
          label="Two lengths at a boundary"
          caption="Normal metal on the left (shaded), superconductor on the right; depth in units of the longer length. The solid curve is |ψ|, rising over ξ; the dashed curve is B, falling over λ. Aluminium: ξ = 1600 nm and λ = 16 nm, so the field is gone long before the condensate has grown, κ = 0.010, type I. Choose niobium: the two lengths are nearly equal, κ = 1.026, just type II. Choose NbTiN film: λ = 250 nm and ξ = 4 nm, κ = 62.5, strongly type II."
        >
          <SupTypes />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The upper critical field of NbTiN"
          question="An NbTiN film has ξ = 4 nm. Estimate Bc2."
          steps={[
            { do: 'Bc2 = Φ0/(2πξ²) = 2.068 × 10⁻¹⁵ / (2π × (4 × 10⁻⁹)²).', why: 'The field at which vortex cores, each about ξ wide, overlap.' },
            { do: 'Bc2 = 20.6 T.', why: 'A short ξ means a very high field.' },
          ]}
          answer={<p>About 20.6 T. That is why NbTiN resonators keep working in the tesla-scale fields that spin qubits need, where aluminium would long since have turned normal.</p>}
        />

        <Rail>
          <Takeaway>
            |ψ|² is the pair density. ξ sets how fast it changes, λ how fast
            B changes, and κ = λ/ξ against 0.707 decides type I or type II.
          </Takeaway>

          <Trap
            claim="Type II superconductors are the poorer kind, because they let field in."
            truth="Letting field in through vortices is what lets them survive strong fields. The wire in every MRI magnet is a type II superconductor."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Lead has κ = 0.446. In a slowly rising field, does a lead sphere let vortices in before it turns normal?"
          answer="No. κ is below 0.707, so lead is type I: the boundary between normal and superconducting regions costs energy, and the sample expels the field until the field is strong enough to destroy superconductivity."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-flux') && (
      <Part
        id="part-flux"
        index={6}
        eyebrow="Flux quanta"
        title="Flux comes in quanta of h/2e"
        lede="The order parameter has one phase across the whole sample. Going round a ring, that phase must come back to itself, and this quantises the flux."
      >
        <Split>
        <Prose>
          <p>
            Take a superconducting ring. Deep inside the metal no current
            flows, and the gradient term of the free energy then ties the
            phase of ψ to the vector potential. Going once round the ring, ψ
            must return to the same value, so its phase may change only by a
            whole number of 2π. The flux through the ring is therefore
          </p>
          <MathText value="\Phi \;=\; n\,\Phi_0, \qquad \Phi_0 \;=\; \frac{h}{2e} \;=\; 2.068 \times 10^{-15}\ \text{Wb}." display />
          <p>
            Φ<sub>0</sub> is the <b>flux quantum</b>. The 2e is the charge of a
            pair: in 1961 two groups (Deaver and Fairbank, Doll and Näbauer)
            measured flux steps of h/2e, not h/e, which was direct evidence
            for pairing.
          </p>
          <p>
            A type II superconductor in a field lets it in as
            <b> vortices</b>. Each is a thin normal core about ξ wide, with
            screening currents circling it over λ, and each carries exactly
            one Φ<sub>0</sub>. So a field B holds B/Φ<sub>0</sub> vortices per
            unit area. They repel and settle into a triangular lattice with
            spacing √(2Φ<sub>0</sub>/(√3 B)).
          </p>
          <p>
            Vortices matter for quantum chips because they move: a vortex
            pushed back and forth by microwave currents dissipates energy,
            which lowers the quality of resonators and qubits. Chips are
            therefore cooled inside magnetic shields
            (<LessonLink id="cryogenics_and_control" />).
          </p>
        </Prose>

        <Figure
          id="vortex"
          label="Vortices in a field"
          caption="A square of type II film 10 µm a side; each dot is one vortex. At 1 mT the density is 0.484 per µm² and the spacing 1.55 µm: 42 lattice sites fit whole inside the square, against the 48 the density predicts over its area, the difference being the edge. In Earth's 50 µT field the spacing is 6.91 µm and 2 sites fit. At 10 mT the spacing falls to 0.49 µm and 480 fit."
        >
          <SupVortex />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Vortices on a chip cooled in Earth's field"
          question="A type II film covering 1 mm² is cooled through Tc in Earth's field of 50 µT. How many vortices does it trap?"
          steps={[
            { do: 'Density = B/Φ0 = 50 × 10⁻⁶ / 2.068 × 10⁻¹⁵ = 2.42 × 10¹⁰ per m², or 0.0242 per µm².', why: 'One flux quantum per vortex.' },
            { do: 'Over 1 mm² = 10⁶ µm²: 24,180 vortices.', why: 'Multiply by the area.' },
          ]}
          answer={<p>About 24,180. Each can dissipate microwave energy, so a qubit chip is cooled inside a magnetic shield that cuts the field by orders of magnitude first.</p>}
        />

        <Rail>
          <Takeaway>
            Flux through a superconducting loop is nΦ<sub>0</sub>, with
            Φ<sub>0</sub> = h/2e = 2.068 × 10<sup>−15</sup> Wb. A type II
            film holds a field B as B/Φ<sub>0</sub> vortices per area.
          </Takeaway>

          <RealWorld title="One quantum in a small ring">
            A ring 10 µm on a side encloses 10<sup>−10</sup> m², so one flux
            quantum through it takes only 20.7 µT, under half of Earth&apos;s
            field. Flux quanta are small, which is what makes SQUIDs such
            sensitive magnetometers (part 08).
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="If flux were quantised in units of h/e, would a ring of fixed size need a larger or smaller field for one quantum?"
          answer="Larger: h/e is twice h/2e, so twice the field. The steps measured in 1961 were the smaller h/2e, which is how the experiments showed the charge carriers are pairs."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-josephson') && (
      <Part
        id="part-josephson"
        index={7}
        eyebrow="Josephson effects"
        title="Pairs tunnelling through a barrier"
        lede="Brian Josephson (1962) predicted that Cooper pairs tunnel through a thin insulator with no voltage at all, and that a voltage makes the current oscillate."
      >
        <Split>
        <Prose>
          <p>
            A <b>Josephson junction</b> is two superconductors separated by a
            barrier thin enough for pairs to tunnel, in qubits a layer of
            aluminium oxide one or two nanometres thick. Each side has its
            own condensate phase; call the difference φ. Josephson found two
            relations:
          </p>
          <MathText value="I \;=\; I_c \sin\varphi, \qquad \frac{d\varphi}{dt} \;=\; \frac{2eV}{\hbar}." display />
          <p>
            <b>DC effect.</b> Any current up to the <b>critical current</b>{' '}
            I<sub>c</sub> flows with no voltage: the phase difference adjusts
            to carry it. I<sub>c</sub> is set by the junction&apos;s normal
            resistance through I<sub>c</sub>R<sub>n</sub> = πΔ/2e
            (Ambegaokar and Baratoff), 0.283 mV for aluminium with
            Δ = 180 µeV, as in <LessonLink id="superconducting_chip" />.
          </p>
          <p>
            <b>AC effect.</b> Hold a voltage V across it and φ winds at
            2eV/ħ, so the current oscillates at f = 2eV/h, which is 483.6 GHz
            per millivolt. The reverse also works: microwaves at frequency f
            lock the voltage to exact steps of hf/2e, the <b>Shapiro
            steps</b>. Voltage standards use this, because the step depends
            only on h, e and a frequency.
          </p>
          <p>
            <b>The RCSJ model.</b> A real junction also has a resistance R
            and a capacitance C in parallel with it. Current conservation
            gives
          </p>
          <MathText value="\frac{\hbar C}{2e}\,\ddot\varphi + \frac{\hbar}{2eR}\,\dot\varphi + I_c \sin\varphi \;=\; I." display />
          <p>
            This is a particle at position φ rolling down a tilted washboard
            potential, with friction set by R and mass set by C. Below
            I<sub>c</sub> the particle sits in a dip: zero voltage. Above,
            it rolls: a voltage. With little capacitance (overdamped) the
            average voltage is I<sub>c</sub>R√(i² − 1), i = I/I<sub>c</sub>.{' '}
            With a large capacitance (underdamped) the particle keeps
            rolling as the current is lowered, so the junction stays in the
            voltage state well below I<sub>c</sub>: the curve is
            <b> hysteretic</b>.
          </p>
        </Prose>

        <Figure
          id="rcsj"
          label="The junction's current-voltage curve"
          caption="Mean voltage in units of IcRn against bias I/Ic, from the RCSJ model on a bias grid of 0.05 Ic; the dashed line is the ohmic resistor. No drive: the overdamped curve √(i² − 1), 1.118 at i = 1.5 and 1.732 at i = 2. With microwaves at ωc and iac = 1, the voltage locks at exactly 1 from i = 1.00 to 1.65 and at 2 from 2.20 to 2.35. With iac = 0.5, step 1 runs from 1.25 to 1.55. Underdamped with βc = 4: the sweep up leaves zero at 1.05, the sweep down (dashed) only falls back at 0.60."
        >
          <SupRcsj />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Frequencies and voltages"
          question="What frequency does a junction at 10 µV radiate, and how far apart are the Shapiro steps under a 10 GHz drive?"
          steps={[
            { do: 'f = 483.6 GHz/mV × 0.010 mV = 4.836 GHz.', why: 'The AC Josephson relation f = 2eV/h.' },
            { do: 'Step spacing = hf/2e = 10 GHz / 483.6 GHz per mV = 20.68 µV.', why: 'The same relation, read backwards.' },
            { do: 'One volt on the first step at 10 GHz takes 1 V / 20.68 µV = 48,360 junctions in series.', why: 'Steps from many junctions add.' },
          ]}
          answer={<p>4.836 GHz and 20.68 µV. Voltage standards are long series arrays of junctions on a chip, all locked to one microwave frequency.</p>}
        />

        <Rail>
          <Takeaway>
            I = I<sub>c</sub> sin φ with no voltage; a voltage turns φ at
            2eV/ħ, 483.6 GHz per mV. The RCSJ model gives the current-voltage
            curve, Shapiro steps and hysteresis.
          </Takeaway>

          <RealWorld title="A nonlinear inductor">
            For small currents the junction acts as an inductor
            L<sub>J</sub> = Φ<sub>0</sub>/(2πI<sub>c</sub>): 10.97 nH at
            I<sub>c</sub> = 30 nA, with Josephson energy E<sub>J</sub>/h =
            14.90 GHz. Because L<sub>J</sub> depends on the current, the LC
            circuit it forms has unequally spaced levels. That circuit is the
            transmon of <LessonLink id="superconducting_chip" />.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="An aluminium junction has Rn = 10 kΩ. What is its critical current?"
          answer="Ic = 0.283 mV / 10 kΩ = 28.3 nA, from Ambegaokar and Baratoff. It is the same number the junction lab in Superconducting Chip gives."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-devices') && (
      <Part
        id="part-devices"
        index={8}
        eyebrow="Devices"
        title="SQUIDs, tunable transmons and kinetic inductance"
        lede="Put two junctions in a loop and flux controls the current. That one idea gives the most sensitive magnetometers and qubits whose frequency can be tuned."
      >
        <Split>
        <Prose>
          <p>
            <b>The DC SQUID.</b> Two junctions in parallel form a
            superconducting loop. Flux quantisation ties their phases:
            φ<sub>1</sub> − φ<sub>2</sub> = 2πΦ/Φ<sub>0</sub>. The currents
            through the two arms then interfere, like two slits, and for a
            small symmetric loop the largest current the pair can carry is
          </p>
          <MathText value="I_c(\Phi) \;=\; 2I_{c0}\,\Big|\cos\frac{\pi\Phi}{\Phi_0}\Big|." display />
          <p>
            It repeats every flux quantum. If the two junctions differ, with
            asymmetry d = (I<sub>1</sub> − I<sub>2</sub>)/(I<sub>1</sub> + I<sub>2</sub>),
            the minimum at Φ<sub>0</sub>/2 is not zero but 2I<sub>c0</sub>d.
            A loop of 1 mm² passes one flux quantum per 2.07 nT, and reading a
            small fraction of a quantum lets SQUID magnetometers resolve
            femtotesla fields.
          </p>
          <p>
            <b>The tunable transmon.</b> Replace a transmon&apos;s single
            junction by a SQUID and E<sub>J</sub> becomes
            E<sub>JΣ</sub>√(cos²(πΦ/Φ<sub>0</sub>) + d² sin²(πΦ/Φ<sub>0</sub>)).
            Its frequency f<sub>01</sub> = √(8E<sub>J</sub>E<sub>C</sub>) − E<sub>C</sub>{' '}
            then moves with flux. With E<sub>JΣ</sub>/h = 20 GHz and
            E<sub>C</sub>/h = 0.25 GHz it is 6.075 GHz at zero flux and
            5.068 GHz at Φ<sub>0</sub>/4. Tuning lets qubits be brought into
            and out of resonance for two-qubit gates, but it also makes them
            sensitive to flux noise, which is why many designs use fixed
            junctions or asymmetric SQUIDs with a smaller tuning range.
          </p>
          <p>
            <b>Kinetic inductance.</b> Pairs have mass, so a supercurrent
            stores kinetic energy, which appears as an inductance. For a thin
            film at low temperature it is
            L<sub>k</sub> = ħR<sub>□</sub>/(πΔ) per square, where
            R<sub>□</sub> is the normal resistance of one square of the film.
            A disordered film with a high R<sub>□</sub> and a large gap has a
            large L<sub>k</sub>, which is used in compact resonators,
            parametric amplifiers and detectors.
          </p>
        </Prose>

        <Figure
          id="squid"
          label="A SQUID, and the transmon that uses one"
          caption="Left: SQUID critical current over 2Ic0 against flux, periodic in Φ0. Right: f01 of a transmon with that SQUID, EJΣ = 20 GHz and EC = 0.25 GHz. With d = 0 the current falls to zero at Φ0/2 and the transmon stops being one (EJ/EC below 10, where the curve breaks off). Choose d = 0.2: the minimum is 0.200 and f01 there is 2.578 GHz. Choose d = 0.5: 0.500 and 4.222 GHz, a smaller tuning range."
        >
          <SupSquid />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Kinetic inductance of an NbTiN wire"
          question="An NbTiN film has Tc = 14 K and R□ = 100 Ω. Find Lk per square, and for a wire 1000 squares long."
          steps={[
            { do: 'Δ = 1.764 × 8.617 × 10⁻⁵ × 14 = 2.128 meV.', why: 'The BCS gap from Tc.' },
            { do: 'Lk = ħR□/(πΔ) = 1.055 × 10⁻³⁴ × 100 / (π × 2.128 × 10⁻³ × 1.602 × 10⁻¹⁹) = 9.85 pH per square.', why: 'Δ converted to joules.' },
            { do: 'For 1000 squares in series: 9.85 nH.', why: 'Squares in series add.' },
          ]}
          answer={<p>9.85 pH per square, and 9.85 nH for 1000 squares, close to the 10.97 nH of a 30 nA junction. A narrow meander of such film is a compact, almost linear inductor.</p>}
        />

        <Rail>
          <Takeaway>
            A SQUID&apos;s critical current is 2I<sub>c0</sub>|cos(πΦ/Φ<sub>0</sub>)|,
            so flux tunes a SQUID transmon. Kinetic inductance
            ħR<sub>□</sub>/(πΔ) per square makes disordered films into
            inductors.
          </Takeaway>

          <Trap
            claim="A symmetric SQUID is always the best choice for a tunable qubit."
            truth="Near Φ0/2 a symmetric SQUID's EJ goes to zero, the qubit leaves the transmon regime, and the frequency becomes very sensitive to flux noise. An asymmetric SQUID gives up range for a gentler slope."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A symmetric SQUID transmon sits at Φ = 0. Is its frequency first-order sensitive to small flux changes there?"
          answer="No. Ic(Φ) has a maximum at Φ = 0, so its slope there is zero and f01 changes only to second order. This flat point is called a sweet spot, and tunable qubits are usually parked at one."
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
        lede="Eight claims, each next to the number or figure that supports it."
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
            Pairs open a gap, the condensate expels field and quantises flux,
            and a junction turns the condensate&apos;s phase into a nonlinear
            inductor. A superconducting qubit uses all three.
          </Takeaway>

          <SelfCheck
            question="Why are superconducting qubits made of aluminium junctions but often wired with niobium or NbTiN?"
            answer="Aluminium grows a clean, thin, self-limiting oxide that makes reliable junctions. Niobium and NbTiN have much larger gaps and Tc, so their wiring and resonators lose less to quasiparticles and, for NbTiN, survive large fields."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has three benches: the BCS gap of aluminium, niobium and NbTiN at any temperature, a Josephson junction&apos;s current-voltage curve with and without microwaves, and a SQUID that tunes a transmon. Next in the Quantum Materials course is <LessonLink id="two_dimensional_materials" />.</>}
        settled={[
          'Tell a superconductor from a perfect conductor by the Meissner effect.',
          'Compute a London depth and the field left at a depth.',
          'Get the BCS gap from Tc and read Δ(T).',
          'Read the gap from the density of states and from a tunnel junction.',
          'Classify type I and type II from κ, and estimate Bc2.',
          'Count flux quanta and vortices.',
          'Use the DC and AC Josephson relations and the RCSJ model.',
          'Tune a transmon with a SQUID and estimate a kinetic inductance.',
        ]}
        deferred={[
          {
            k: 'Superconducting qubits',
            v: <>The transmon, its readout and its losses are the subject of <LessonLink id="superconducting_chip" />; the dilution refrigerator and shielding are in <LessonLink id="cryogenics_and_control" />; the platforms are compared in <LessonLink id="qubit_modalities" />.</>,
          },
          {
            k: 'Not covered here',
            v: 'High-temperature cuprate and iron-based superconductors, unconventional pairing, and the microscopic Ginzburg-Landau derivation (Gor\'kov). Topological superconductors and Majorana modes are taken up in Topological Matter.',
          },
          {
            k: 'Further reading',
            v: 'M. Tinkham, Introduction to Superconductivity, 2nd ed.: the chapters on the London equations, BCS theory, Ginzburg-Landau theory, magnetic properties of type II superconductors and the Josephson effect, including the RCSJ model. J. F. Annett, Superconductivity, Superfluids and Condensates: the chapters on BCS theory and Ginzburg-Landau theory. M. P. Marder, Condensed Matter Physics, 2nd ed.: superconductivity. J. Bardeen, L. N. Cooper and J. R. Schrieffer, Phys. Rev. 108, 1175 (1957). B. D. Josephson, Phys. Lett. 1, 251 (1962). V. Ambegaokar and A. Baratoff, Phys. Rev. Lett. 10, 486 (1963).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
