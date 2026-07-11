// Data for the Research "studio" workspaces. Unlike projectWorkspaces (which
// teach you to build a thing step by step), these describe a scientific question
// and drive an interactive laboratory: background, literature, live tools,
// published comparisons, a notebook and open problems.

const WORKSPACES = {
  'fault-tolerant-surface-code-lattice-surgery': {
    slug: 'fault-tolerant-surface-code-lattice-surgery',
    level: 'research',
    levelLabel: 'Research',
    tag: 'Fault Tolerance',
    title: 'Fault-Tolerant Logical Qubit via Surface Code + Lattice Surgery',
    estimate: 'Open-ended',
    tools: ['surface-code-studio', 'lattice-surgery'],

    overview:
      'The surface code is the leading route to a fault-tolerant quantum computer: a single logical qubit is spread across a 2D lattice of physical qubits, protected by repeatedly measuring local stabilizers and correcting the errors they reveal. Because every operation is 2D-nearest-neighbour, it maps cleanly onto real superconducting and neutral-atom hardware, and in 2023 Google demonstrated that scaling the code from distance 3 to 5 actually lowered the logical error rate — the first experimental sign of being below threshold. This studio lets you reproduce that physics in the browser and then perform a logical two-qubit gate the way a fault-tolerant machine would: by lattice surgery.',

    researchQuestion:
      'How does a surface code suppress logical errors as its distance grows, where is the fault-tolerance threshold, and how do you compute on the protected qubits without ever breaking the encoding?',

    background: [
      { title: 'Stabilizers & syndromes', body: 'The code space is the simultaneous +1 eigenspace of a set of commuting Pauli operators (the stabilizers). Measuring them is non-destructive: it reveals where errors happened (the "syndrome") without collapsing the logical information. A star/plaquette that flips is a defect at the end of an error chain.' },
      { title: 'Code distance d', body: 'The distance is the length of the shortest logical operator — the fewest physical errors that can corrupt the logical qubit undetected. A distance-d code corrects any ⌊(d−1)/2⌋ errors. Larger d means longer, less likely error chains are needed to cause a logical failure.' },
      { title: 'Decoding', body: 'A decoder infers the most likely physical error from the syndrome. For surface codes the workhorse is minimum-weight perfect matching (MWPM): pair up defects so the total error path is shortest. A residual error+correction loop that wraps the torus is a logical error the decoder could not see.' },
      { title: 'Threshold', body: 'Below a critical physical error rate p_th, increasing d drives the logical error rate exponentially toward zero; above it, more qubits make things worse. The crossing point of the p_L-versus-p curves for different d is the threshold — about 10% for this idealised code-capacity model, and around 1% for realistic circuit-level noise.' },
      { title: 'Lattice surgery', body: 'To entangle two logical qubits you merge their patches along a shared boundary, which measures a joint logical parity (Z⊗Z or X⊗X), then split them again. With one ancilla patch this yields a fault-tolerant logical CNOT — no physically impossible transversal gate required.' },
    ],

    keyConcepts: [
      'Stabilizer formalism', 'Syndrome extraction', 'Code distance & logical operators',
      'Minimum-weight perfect matching', 'Fault-tolerance threshold', 'Lattice surgery / logical CNOT',
    ],

    literature: [
      {
        title: 'Fault-tolerant quantum computation by anyons',
        authors: 'A. Kitaev', year: 2003, arxiv: 'quant-ph/9707021',
        contribution: 'Introduced the toric/surface code and topological error correction.',
        why: 'The origin of the whole architecture — logical information stored in global topology, protected from any local noise.',
      },
      {
        title: 'Surface codes: Towards practical large-scale quantum computation',
        authors: 'Fowler, Mariantoni, Martinis, Cleland', year: 2012, arxiv: '1208.0928',
        contribution: 'The definitive practical blueprint: stabilizer circuits, thresholds (~1%), and resource estimates.',
        why: 'The reference every hardware roadmap is built on; defines what "practical" surface-code computing requires.',
      },
      {
        title: 'Surface code quantum computing by lattice surgery',
        authors: 'Horsman, Fowler, Devitt, Van Meter', year: 2012, arxiv: '1111.4022',
        contribution: 'Showed how merge/split operations perform logical gates with only 2D-local operations.',
        why: 'The method this studio uses for the logical CNOT — and the basis of most modern FT compilation.',
      },
      {
        title: 'Suppressing quantum errors by scaling a surface code logical qubit',
        authors: 'Google Quantum AI (Acharya et al.)', year: 2023, arxiv: '2207.06431',
        contribution: 'First experimental demonstration that a larger code (d=5) beats a smaller one (d=3).',
        why: 'The milestone result: crossing below threshold on real hardware, exactly the scaling you probe here.',
      },
    ],

    experimentControls: [
      { name: 'Code distance d', options: '3, 5, 7, 9', effect: 'Sets the lattice size L×L. Larger d suppresses logical errors below threshold but costs ~d² physical qubits.' },
      { name: 'Physical error rate p', options: '0.5% – 20%', effect: 'Per-qubit probability of an error each cycle. Sweep it to find where the code helps versus hurts.' },
      { name: 'Noise model', options: 'Bit-flip · Phase-flip · Depolarizing', effect: 'Which error channel acts. Bit-flip/phase-flip are dual single sectors; depolarizing combines both.' },
      { name: 'Decoder', options: 'MWPM · Greedy', effect: 'MWPM is the exact minimum-weight matcher (high threshold); greedy is a weaker baseline for comparison.' },
    ],

    analysisNotes:
      'The headline metric is the logical error rate per cycle, p_L. Sub-threshold you should see p_L fall roughly like (p/p_th)^(d/2): every two extra units of distance square the suppression. The crossing of the curves locates the threshold. Comparing MWPM to the greedy decoder shows how much the threshold depends on decoder quality — a real research trade-off, since better decoders cost more classical runtime.',

    publishedComparison: {
      rows: [
        { metric: 'Code-capacity threshold (MWPM)', sim: '≈ 10% (this studio)', published: '≈ 10.3% (toric code, independent noise)' },
        { metric: 'Sub-threshold scaling', sim: 'p_L falls as d grows below ~10%', published: 'p_L ∝ (p/p_th)^{⌊(d+1)/2⌋}' },
        { metric: 'Circuit-level threshold', sim: 'not modelled (code capacity only)', published: '≈ 0.5–1% (Fowler 2012; Google 2023)' },
      ],
      discussion:
        'This studio uses the code-capacity model — errors on data qubits, perfect syndrome extraction — so its threshold (~10%) is far higher than a real device\'s (~1%). The gap is the cost of imperfect stabilizer measurements and finite rounds, which realistic simulators (Stim + circuit-level noise) include. The qualitative story — exponential suppression with distance below threshold — is identical.',
    },

    openProblems: [
      'Can decoders be made both faster and more accurate? Real-time decoding at MHz cycle rates is an open engineering frontier.',
      'How do you reduce the enormous qubit overhead? qLDPC codes promise far fewer physical qubits per logical qubit than the surface code.',
      'What is the true circuit-level threshold on a given hardware platform, once leakage, crosstalk and measurement error are included?',
      'How should magic-state distillation and lattice surgery be scheduled to minimise space-time volume for a real algorithm?',
      'Do biased-noise codes (e.g. XZZX) or hardware with structured noise beat the standard surface code in practice?',
    ],

    references: [
      { cite: 'Kitaev, Fault-tolerant quantum computation by anyons (2003)', arxiv: 'quant-ph/9707021' },
      { cite: 'Dennis, Kitaev, Landahl, Preskill, Topological quantum memory (2002)', arxiv: 'quant-ph/0110143' },
      { cite: 'Fowler et al., Surface codes: Towards practical large-scale quantum computation (2012)', arxiv: '1208.0928' },
      { cite: 'Horsman et al., Surface code quantum computing by lattice surgery (2012)', arxiv: '1111.4022' },
      { cite: 'Google Quantum AI, Suppressing quantum errors by scaling a surface code logical qubit (2023)', arxiv: '2207.06431' },
      { cite: 'Higgott, PyMatching: A fast MWPM decoder (2022)', arxiv: '2105.13082' },
    ],
  },

  'random-circuit-sampling-xeb': {
    slug: 'random-circuit-sampling-xeb',
    level: 'research',
    levelLabel: 'Research',
    tag: 'Quantum Advantage',
    title: 'Random Circuit Sampling & Cross-Entropy Benchmarking for Quantum-Advantage Verification',
    estimate: 'Open-ended',
    tools: ['rcs-xeb-studio', 'porter-thomas-lab'],

    overview:
      'Random Circuit Sampling (RCS) is the task on which the first claims of quantum computational advantage were staked — Google’s 53-qubit Sycamore in 2019 and USTC’s Zuchongzhi soon after. The idea is deceptively simple: run a random circuit, collect measurement samples, and score them with a fidelity estimator called linear cross-entropy benchmarking (XEB). A perfect device scores F ≈ 1; a classical machine that can only guess uniformly scores F ≈ 0. The catch is that computing the XEB score at all requires the ideal output probabilities — and simulating those for a deep circuit on tens of qubits is what a classical supercomputer struggles to do. This studio lets you run the full RCS + XEB loop in the browser for tractable qubit counts and see exactly why the argument works.',

    researchQuestion:
      'How does linear XEB read a circuit’s fidelity straight out of measurement samples, why do deep random circuits converge to Porter–Thomas statistics, and what makes reproducing their output distribution classically intractable — the evidentiary core of a quantum-advantage claim?',

    background: [
      { title: 'Random circuits', body: 'An RCS circuit alternates layers: a Haar-random single-qubit gate on every qubit, then a fixed pattern of two-qubit entanglers (CZ) in a brickwork whose offset alternates each cycle. Over depth this scrambles the state across all 2ⁿ amplitudes, driving the output toward a maximally random distribution.' },
      { title: 'Linear XEB', body: 'Given samples {x} and the ideal probabilities p, the linear cross-entropy fidelity is F = 2ⁿ·⟨p(x)⟩ − 1. A perfect sampler draws x with probability p(x), so ⟨2ⁿp⟩ → 2 and F → 1; a uniform sampler gives ⟨2ⁿp⟩ = 1 and F → 0. XEB therefore estimates the circuit fidelity directly from data.' },
      { title: 'Porter–Thomas', body: 'For a deep Haar-random circuit the output probabilities are themselves random, distributed as P(p) = N·e⁻ᴺᵖ with N = 2ⁿ. Equivalently y = N·p follows a unit-mean exponential e⁻ʸ. This anti-concentration — no single bitstring dominates — is what makes the distribution hard to spoof and gives XEB its meaning.' },
      { title: 'Fidelity decay', body: 'Each gate carries a small error, so a circuit of G gates holds fidelity roughly ∏(1−e) ≈ e⁻ᴳᵉ. Deeper and wider circuits decay faster, so an advantage experiment lives at the edge: deep enough that classical simulation is hard, shallow enough that XEB is still measurably above zero.' },
      { title: 'The advantage argument', body: 'To even score a device you must compute p(x). Exact simulation stores 2ⁿ complex amplitudes (a petabyte near n = 50) and the best tensor-network methods scale with circuit depth and connectivity. When the classical cost of matching the observed XEB exceeds the quantum runtime by orders of magnitude, the experiment claims advantage — a claim that later, better classical algorithms can and do erode.' },
    ],

    keyConcepts: [
      'Random circuit sampling', 'Linear cross-entropy (XEB)', 'Porter–Thomas distribution',
      'Anti-concentration', 'Circuit fidelity & error budget', 'Classical simulation hardness',
    ],

    literature: [
      {
        title: 'Characterizing Quantum Supremacy in Near-Term Devices',
        authors: 'Boixo, Isakov, Smelyanskiy, Babbush, et al.', year: 2018, arxiv: '1608.00263',
        contribution: 'Defined the RCS benchmark and cross-entropy fidelity, and the Porter–Thomas argument for hardness.',
        why: 'The theoretical blueprint for every later advantage experiment — and the protocol this studio reproduces.',
      },
      {
        title: 'Quantum supremacy using a programmable superconducting processor',
        authors: 'Arute et al. (Google Quantum AI)', year: 2019, arxiv: '1910.11333',
        contribution: 'The 53-qubit Sycamore experiment: measured XEB ≈ 0.2% on a circuit estimated as classically intractable.',
        why: 'The first experimental quantum-advantage claim, built entirely on the RCS + XEB method you use here.',
      },
      {
        title: 'Strong quantum computational advantage using a superconducting quantum processor',
        authors: 'Wu et al. (Zuchongzhi / USTC)', year: 2021, arxiv: '2106.14734',
        contribution: 'Extended RCS to 56–60 qubits with higher fidelity, widening the classical–quantum gap.',
        why: 'Independent confirmation on a different platform — advantage is a moving target, not a one-off.',
      },
      {
        title: 'Leapfrogging Sycamore: classical simulation of RCS',
        authors: 'Pan, Chen, Zhang (and related tensor-network work)', year: 2022, arxiv: '2111.03011',
        contribution: 'Classical tensor-network algorithms reproduced Sycamore-scale XEB in days, then hours.',
        why: 'Shows why advantage claims are provisional: the classical baseline keeps improving, so the bar keeps rising.',
      },
    ],

    experimentControls: [
      { name: 'Qubits n', options: '4 – 12', effect: 'Sets the Hilbert-space size 2ⁿ. Exact simulation cost doubles with each qubit; 12 qubits already stores 4096 amplitudes per circuit.' },
      { name: 'Depth (cycles)', options: '1 – 24', effect: 'Number of (single-qubit + entangling) layers. Deeper circuits anti-concentrate toward Porter–Thomas but lose fidelity faster.' },
      { name: '1- / 2-qubit error', options: 'e₁ ≤ 2%, e₂ ≤ 5%', effect: 'Per-gate error probabilities. The predicted circuit fidelity is ∏(1−e) over all gates; XEB should track it.' },
      { name: 'Shots', options: '2k – 100k', effect: 'Number of measurement samples. More shots shrink the statistical noise on the XEB estimate.' },
    ],

    analysisNotes:
      'The headline check is XEB versus predicted fidelity: sampling from f·p_ideal + (1−f)·uniform (the global-white-noise model) makes the measured XEB land on f, confirming that XEB reads fidelity out of samples. The Porter–Thomas lab is the other half of the story: watch the rescaled-probability histogram relax onto e⁻ʸ as depth grows, with the variance of y approaching 1 and the collision probability Σp² approaching the ideal 2/(2ⁿ+1). Together these say the device is both accurate (high XEB) and sampling from a genuinely scrambled, hard-to-fake distribution.',

    publishedComparison: {
      rows: [
        { metric: 'XEB reads fidelity', sim: 'measured XEB ≈ predicted ∏(1−e)', published: 'XEB is an unbiased fidelity estimator (Boixo 2018; Arute 2019)' },
        { metric: 'Sycamore XEB', sim: 'few-% at high depth (this studio)', published: '≈ 0.2% at n=53, depth-20 (Arute 2019)' },
        { metric: 'Output statistics', sim: 'histogram → e⁻ʸ, Σp² → 2/(N+1)', published: 'Porter–Thomas for deep Haar-random circuits' },
        { metric: 'Classical cost', sim: 'exact 2ⁿ statevector (≤ 12 qubits)', published: 'exponential in n; tensor networks scale with depth/treewidth' },
      ],
      discussion:
        'This studio simulates the ideal distribution exactly, so it is limited to the classically-easy regime (n ≤ 12) — the whole point of an advantage experiment is to run where this is impossible. What transfers faithfully is the logic: XEB tracks fidelity, the distribution is Porter–Thomas, and the classical cost of computing p(x) is what an advantage claim rests on. The later tensor-network simulations of Sycamore are the reminder that this cost is an algorithmic frontier, not a fixed wall.',
    },

    openProblems: [
      'Where is the true crossover? Better classical algorithms (tensor networks, secondary-storage Schrödinger–Feynman) keep shrinking the quantum lead — is there a circuit family with a provable, durable gap?',
      'Can XEB be spoofed? Algorithms that produce high XEB without sampling the true distribution challenge XEB as evidence of advantage.',
      'How do you verify advantage at scale when you can no longer compute the ideal probabilities to score XEB at all?',
      'What is the right benchmark beyond RCS — one that is both hard to simulate and useful (optimization, sampling for ML, physics)?',
      'How does correlated / non-Markovian hardware noise change the fidelity model F ≈ ∏(1−e) that underpins XEB interpretation?',
    ],

    references: [
      { cite: 'Boixo et al., Characterizing Quantum Supremacy in Near-Term Devices (2018)', arxiv: '1608.00263' },
      { cite: 'Arute et al., Quantum supremacy using a programmable superconducting processor (2019)', arxiv: '1910.11333' },
      { cite: 'Wu et al., Strong quantum computational advantage (Zuchongzhi, 2021)', arxiv: '2106.14734' },
      { cite: 'Pan & Zhang, Simulating the Sycamore quantum supremacy circuits (2021)', arxiv: '2103.03074' },
      { cite: 'Aaronson & Chen, Complexity-Theoretic Foundations of Quantum Supremacy Experiments (2016)', arxiv: '1612.05903' },
    ],
  },

  'qldpc-low-overhead-decoding': {
    slug: 'qldpc-low-overhead-decoding',
    level: 'research',
    levelLabel: 'Research',
    tag: 'qLDPC Codes',
    title: 'Decoding Quantum LDPC Codes for Low-Overhead Fault Tolerance',
    estimate: 'Open-ended',
    tools: ['qldpc-studio', 'qldpc-overhead'],

    overview:
      'The surface code is the safe route to fault tolerance, but it is ruinously expensive: every logical qubit demands its own patch of roughly 2d² physical qubits, so a useful machine needs millions. Quantum low-density parity-check (qLDPC) codes break that scaling. By spreading many logical qubits across one shared block of qubits — while keeping every stabilizer sparse and geometrically reasonable — they encode at a finite rate k/n instead of vanishing rate. Bravyi et al. (2024) made this concrete with bivariate-bicycle codes such as the [[144,12,12]] "gross" code: 12 logical qubits at distance 12 from only 144 physical qubits, an order of magnitude below the surface code, with a circuit-level threshold near 0.8%. This studio builds those codes, decodes them with belief propagation + ordered-statistics (BP+OSD), and weighs the overhead saving directly.',

    researchQuestion:
      'How do bivariate-bicycle qLDPC codes encode many logical qubits at high rate while staying sparse, why does belief propagation alone fail to decode them, and how much physical-qubit overhead does this actually save versus the surface code at the same distance?',

    background: [
      { title: 'From surface code to LDPC', body: 'The surface code is a qLDPC code of vanishing rate: k = 1 logical qubit for n ≈ 2d² physical ones, so the rate k/n → 0. A general qLDPC code keeps checks sparse (bounded weight, here 6) but lets k grow with n, reaching a finite rate — many logical qubits per block. That is the whole overhead argument.' },
      { title: 'Bivariate-bicycle construction', body: 'Take two commuting cyclic-shift matrices x and y on an l×m torus and two sparse polynomials A = Σ xᵃyᵇ, B = Σ xᶜyᵈ. Then Hx = [A | B] and Hz = [Bᵀ | Aᵀ]. Because x and y commute, Hx·Hzᵀ = AB + BA = 0 automatically, so this is a valid CSS code with n = 2lm qubits and weight-6 checks.' },
      { title: 'Rate and distance', body: 'The number of logical qubits is k = n − rank(Hx) − rank(Hz); the distance d is the lightest logical operator. The gross code reaches [[144,12,12]] — rate 1/12, distance 12 — where the equivalent surface-code memory would need 12 × (2·12²) ≈ 3400 qubits.' },
      { title: 'Tanner-graph decoding (BP)', body: 'Decoding infers the error from the syndrome by passing messages on the Tanner graph (checks ↔ qubits). Belief propagation is fast and near-optimal for classical LDPC codes, but quantum codes are highly degenerate — many errors share a syndrome and form symmetric stabilizers — so BP frequently oscillates and fails to converge.' },
      { title: 'BP + OSD', body: 'Ordered-statistics decoding rescues BP: it takes BP’s soft reliabilities, selects a most-reliable full-rank set of qubits, and solves the syndrome equations exactly on them. BP+OSD is the workhorse decoder that makes qLDPC codes practically usable, at the cost of extra classical linear algebra per failed shot.' },
    ],

    keyConcepts: [
      'qLDPC codes & finite rate', 'CSS / stabilizer formalism', 'Bivariate-bicycle construction',
      'Tanner-graph belief propagation', 'Ordered-statistics decoding (OSD)', 'Physical-qubit overhead',
    ],

    literature: [
      {
        title: 'High-threshold and low-overhead fault-tolerant quantum memory',
        authors: 'Bravyi, Cross, Gambetta, Maslov, Rall, Yoder', year: 2024, arxiv: '2308.07915',
        contribution: 'Introduced the bivariate-bicycle codes (incl. the [[144,12,12]] gross code) with a ~0.8% circuit-level threshold and a concrete syndrome-extraction circuit.',
        why: 'The paper this studio reproduces — the result that put low-overhead qLDPC memory on hardware roadmaps.',
      },
      {
        title: 'Degenerate quantum LDPC codes with good finite length performance',
        authors: 'Panteleev & Kalachev', year: 2021, arxiv: '1904.02703',
        contribution: 'Introduced BP+OSD decoding for quantum LDPC codes and demonstrated strong finite-size performance.',
        why: 'The decoding method at the heart of this project — why BP needs an OSD partner.',
      },
      {
        title: 'Quantum LDPC codes with almost linear minimum distance',
        authors: 'Panteleev & Kalachev', year: 2022, arxiv: '2012.04068',
        contribution: 'Constructed asymptotically good qLDPC codes (finite rate and linear distance).',
        why: 'The theory establishing that qLDPC codes can be good in the scaling limit, motivating the whole program.',
      },
      {
        title: 'Decoding quantum LDPC codes (BP-OSD software)',
        authors: 'Roffe, White, Burton, Campbell', year: 2020, arxiv: '2005.07016',
        contribution: 'Open BP+OSD implementation and benchmarks that became the community standard.',
        why: 'The reference decoder whose logic this studio’s BP+OSD mirrors in the browser.',
      },
    ],

    experimentControls: [
      { name: 'Code family', options: 'toy · [[72,12,6]] · [[144,12,12]]', effect: 'Selects the bivariate-bicycle parameters (l, m, polynomials). Larger codes raise distance and lower the overhead but cost more to decode.' },
      { name: 'Physical error rate p', options: '0.5% – 8%', effect: 'Independent Z-error probability per data qubit (code-capacity model). Sweep it to trace the logical error rate.' },
      { name: 'Decoder', options: 'BP · BP + OSD', effect: 'Belief propagation alone versus BP with ordered-statistics fallback — the OSD study shows how many failures OSD recovers.' },
      { name: 'Matched distance d', options: '2 · 6 · 12', effect: 'Used in the overhead comparison: the surface code needs 2d²−1 qubits per logical at the same distance.' },
    ],

    analysisNotes:
      'Two readings matter. First, the logical error rate p_L versus p: a good code plus BP+OSD pushes p_L below p and steepens with distance, the sub-threshold signature. Second, the overhead: physical qubits per logical qubit is n/k for the qLDPC code versus 2d²−1 for the surface code — for the gross code that is 12 versus ~287, a ~24× saving at distance 12. The decoder study exposes the catch: plain BP leaves a large fraction of shots unconverged on degenerate errors, and OSD is what converts that raw rate into a usable one.',

    publishedComparison: {
      rows: [
        { metric: 'Gross code parameters', sim: '[[144,12,12]] built here (k from rank)', published: '[[144,12,12]] (Bravyi 2024)' },
        { metric: 'Check weight', sim: '6 (weight-6 X and Z checks)', published: '6 (bivariate-bicycle)' },
        { metric: 'Overhead vs surface (d=12)', sim: 'n/k = 12 vs 2d²−1 ≈ 287 → ~24×', published: '~10–25× depending on target logical rate' },
        { metric: 'Threshold', sim: 'code-capacity sweep (BP+OSD)', published: '≈ 0.8% circuit-level (Bravyi 2024)' },
      ],
      discussion:
        'This studio uses the code-capacity model — independent data-qubit errors and perfect syndrome extraction — so its threshold is higher than the ~0.8% circuit-level figure, which includes faulty measurements and the depth-7 extraction schedule. What reproduces faithfully is the structure: the exact code parameters and rate, weight-6 sparse checks, the failure of BP alone, and the dramatic overhead reduction that is the entire reason qLDPC codes matter.',
    },

    openProblems: [
      'How do you route the non-local checks of a qLDPC code on a hardware graph that is only 2D-local? Long-range couplers, reconfigurable atoms, or bilayer layouts are all active proposals.',
      'What is the fastest accurate decoder? BP+OSD’s ordered-statistics step is superlinear; real-time decoding at MHz cycle rates for qLDPC codes is unsolved.',
      'How do you perform fault-tolerant logical gates on qLDPC codes, where lattice surgery is far less obvious than on the surface code?',
      'Can we construct codes that are simultaneously high-rate, high-distance, hardware-local, and easy to decode — or are these in fundamental tension?',
      'How does the ~0.8% threshold move under realistic, correlated, and leakage noise on a specific platform?',
    ],

    references: [
      { cite: 'Bravyi et al., High-threshold and low-overhead fault-tolerant quantum memory (2024)', arxiv: '2308.07915' },
      { cite: 'Panteleev & Kalachev, Degenerate quantum LDPC codes with good finite length performance (2021)', arxiv: '1904.02703' },
      { cite: 'Panteleev & Kalachev, Quantum LDPC codes with almost linear minimum distance (2022)', arxiv: '2012.04068' },
      { cite: 'Roffe et al., Decoding across the quantum LDPC code landscape (2020)', arxiv: '2005.07016' },
      { cite: 'Tillich & Zémor, Quantum LDPC codes with positive rate and minimum distance ∝ √n (2014)', arxiv: '0903.0566' },
    ],
  },

  'utility-scale-trotter-pec': {
    slug: 'utility-scale-trotter-pec',
    level: 'research',
    levelLabel: 'Research',
    tag: 'Error Mitigation',
    title: 'Utility-Scale Trotterized Ising Dynamics with Probabilistic Error Cancellation',
    estimate: 'Open-ended',
    tools: ['trotter-ising-lab', 'error-mitigation-studio'],

    overview:
      'In 2023 IBM ran a 127-qubit Trotterized Ising simulation whose circuit volume was too large for brute-force classical simulation, and — crucially — recovered accurate expectation values not by error correction but by error mitigation. The idea of "utility before fault tolerance" is that even a noisy device can produce trustworthy answers if you model its noise and undo its effect in post-processing. This studio reproduces that workflow at a tractable scale: evolve a transverse-field Ising model in Trotter steps, watch hardware noise multiply every observable by e^(−Γ), and then recover the exact value with the two dominant mitigation techniques — zero-noise extrapolation and probabilistic error cancellation — while feeling the sampling-overhead cost that makes them practical only up to a point.',

    researchQuestion:
      'How does a noisy device systematically bias an expectation value, and how do zero-noise extrapolation and probabilistic error cancellation remove that bias — at what cost in variance and sampling overhead, and where does each method break down?',

    background: [
      { title: 'Trotterized Ising dynamics', body: 'Time evolution under H = −J Σ Z_iZ_j − h Σ X_i is approximated by repeating a Trotter step: an RZZ layer on every bond followed by an RX(θ_h) layer on every qubit. The Kim experiment fixed RZZ to the Clifford angle π/2 and swept θ_h, so the circuit is easy to describe but non-Clifford and hard to simulate at scale.' },
      { title: 'Noise as a multiplicative bias', body: 'To first order, incoherent gate noise acts like global depolarization: a Pauli observable comes back as ⟨O⟩_noisy = e^(−Γ)·⟨O⟩_ideal, where Γ ∝ (circuit depth × per-gate error). The signal decays exponentially with circuit volume — the core obstacle to useful near-term computation.' },
      { title: 'Zero-noise extrapolation (ZNE)', body: 'Deliberately amplify the noise by a factor λ (e.g. by stretching or folding gates), measure the observable at λ = 1, 2, 3…, then extrapolate back to λ = 0. A linear fit is simple but biased when the true decay is exponential; an exponential fit removes that bias if the model is right. ZNE is cheap but its extrapolation amplifies statistical noise.' },
      { title: 'Probabilistic error cancellation (PEC)', body: 'Learn the noise channel (a sparse Pauli–Lindblad model) and invert it. The inverse is not a physical channel, so you sample from a signed quasi-probability decomposition; averaging gives an UNBIASED estimate of the ideal observable. The price is a sampling overhead γ² = e^(2Γ): every extra unit of noise cancelled multiplies the shots needed.' },
      { title: 'Noise learning & validation', body: 'PEC only works if the noise model is accurate, so a learning step (sparse Pauli–Lindblad tomography) precedes it. Because none of this is provably correct at scale, utility-scale results are cross-checked against classical baselines — tensor networks, Clifford perturbation theory — wherever those remain tractable.' },
    ],

    keyConcepts: [
      'Trotterized Hamiltonian simulation', 'Depolarizing noise model', 'Zero-noise extrapolation',
      'Probabilistic error cancellation', 'Sparse Pauli–Lindblad noise', 'Bias–variance & sampling overhead',
    ],

    literature: [
      {
        title: 'Evidence for the utility of quantum computing before fault tolerance',
        authors: 'Kim, Eddins, Anand, … Kandala (IBM)', year: 2023, arxiv: '2306.16608',
        contribution: 'The 127-qubit Trotterized Ising experiment: accurate observables at classically hard circuit volume using ZNE.',
        why: 'The headline "utility" result this studio reproduces in miniature.',
      },
      {
        title: 'Probabilistic error cancellation with sparse Pauli–Lindblad models',
        authors: 'van den Berg, Minev, Kandala, Temme (IBM)', year: 2023, arxiv: '2201.09866',
        contribution: 'A learnable, scalable noise model and the PEC protocol that inverts it for unbiased estimates.',
        why: 'The PEC method and sampling-overhead argument at the centre of this project.',
      },
      {
        title: 'Error mitigation for short-depth quantum circuits',
        authors: 'Temme, Bravyi, Gambetta', year: 2017, arxiv: '1612.02058',
        contribution: 'Introduced both zero-noise extrapolation and probabilistic error cancellation.',
        why: 'The founding paper for the two techniques you compare here.',
      },
      {
        title: 'Digital zero noise extrapolation for quantum error mitigation',
        authors: 'Giurgica-Tiron, Hindy, LaRose, Mari, Zeng', year: 2020, arxiv: '2005.10921',
        contribution: 'Practical unitary-folding ZNE and a study of extrapolation models (linear, exponential, Richardson).',
        why: 'Grounds the linear-vs-exponential extrapolation choice this studio lets you compare.',
      },
    ],

    experimentControls: [
      { name: 'Qubits n / steps', options: 'n ≤ 12 · steps ≤ 14', effect: 'Sets the exact-simulation size and circuit depth. Depth drives the noise strength Γ and the classical-simulation cost.' },
      { name: 'Drive angle θ_h', options: '0 → π/2', effect: 'The RX rotation swept in the experiment. θ_h = 0 leaves the state polarized; θ_h = π/2 is Clifford; intermediate angles are the hard, interesting regime.' },
      { name: 'Error / 2-qubit gate', options: '0.1% – 2%', effect: 'Per-gate incoherent error. Combined with gate count it fixes Γ, hence the observable decay e^(−Γ) and the PEC overhead e^(2Γ).' },
      { name: 'Noise-scale factors λ / shots', options: 'λ = 1…3 · up to 40k shots', effect: 'ZNE amplification points and measurement statistics. More shots shrink error bars; more/again amplification improves the extrapolation.' },
    ],

    analysisNotes:
      'The unmitigated value sits well below the exact one — that gap is the noise bias e^(−Γ). ZNE-linear removes part of it but keeps a residual because the true decay is exponential; ZNE-exponential removes essentially all of it when the model matches, at the cost of extra extrapolation variance. PEC is unbiased by construction, but its error bar grows like √(e^(2Γ)) — the sampling overhead. Turn up the error rate and depth and the PEC overhead runs away exponentially while ZNE degrades gracefully: that is the practical trade-off that decides which method (or blend) a real experiment uses.',

    publishedComparison: {
      rows: [
        { metric: 'Mitigation removes bias', sim: 'ZNE-exp & PEC ≈ exact; raw biased low', published: 'ZNE recovered accurate ⟨O⟩ at 127 qubits (Kim 2023)' },
        { metric: 'PEC overhead', sim: 'γ² = e^(2Γ), explodes with depth', published: 'γ² sampling cost, sparse Pauli–Lindblad (van den Berg 2023)' },
        { metric: 'Extrapolation model', sim: 'linear biased, exponential unbiased', published: 'exponential/Richardson fits standard (2005.10921)' },
        { metric: 'Noise model', sim: 'global-depolarizing (code-capacity of noise)', published: 'learned sparse Pauli–Lindblad channel' },
      ],
      discussion:
        'This studio uses a single global-depolarizing parameter Γ rather than a learned per-qubit Pauli–Lindblad model, and exact small-system dynamics rather than a 127-qubit device — so it is a teaching reduction, not the experiment. What it captures exactly is the logic: noise biases observables multiplicatively, ZNE and PEC remove that bias in complementary ways, and PEC’s unbiasedness is bought with an exponential sampling overhead. Those are the ideas that make "utility before fault tolerance" both possible and limited.',
    },

    openProblems: [
      'How accurately can the noise be learned at scale, and how do model errors propagate into PEC bias?',
      'What is the real reach of mitigation? The sampling overhead γ² = e^(2Γ) grows exponentially, so mitigation buys circuit volume only logarithmically — where exactly is the wall?',
      'How do you validate a utility-scale result when every classical baseline (tensor networks, Clifford methods) has also run out?',
      'Can ZNE and PEC be combined optimally, or with learning-based / symmetry-based mitigation, to beat either alone?',
      'How do coherent and non-Markovian errors — which break the simple e^(−Γ) picture — change what mitigation can recover?',
    ],

    references: [
      { cite: 'Kim et al., Evidence for the utility of quantum computing before fault tolerance (2023)', arxiv: '2306.16608' },
      { cite: 'van den Berg et al., Probabilistic error cancellation with sparse Pauli–Lindblad models (2023)', arxiv: '2201.09866' },
      { cite: 'Temme, Bravyi, Gambetta, Error mitigation for short-depth quantum circuits (2017)', arxiv: '1612.02058' },
      { cite: 'Giurgica-Tiron et al., Digital zero noise extrapolation for quantum error mitigation (2020)', arxiv: '2005.10921' },
      { cite: 'Cai et al., Quantum error mitigation (review) (2022)', arxiv: '2210.00921' },
    ],
  },

  'provable-quantum-kernel-speedup': {
    slug: 'provable-quantum-kernel-speedup',
    level: 'research',
    levelLabel: 'Research',
    tag: 'Provable QML',
    title: 'Quantum Kernel Methods with a Provable Speed-up and Generalization Study',
    estimate: 'Open-ended',
    tools: ['provable-kernel-studio', 'generalization-lab'],

    overview:
      'Most quantum-machine-learning speed-ups are heuristic — measured on a benchmark, not proven. Liu, Arunachalam & Temme (2021) built the first exception: a supervised-learning problem with a rigorous, robust quantum advantage that holds against every efficient classical learner. The trick is to hide the structure behind the discrete logarithm. Data are elements of a large cyclic group ℤ_p×; the label of x depends on whether its discrete log log_g(x) falls in the first or second half of the group. A quantum feature map can evaluate a kernel that respects the log-domain geometry in polynomial time, so a kernel SVM learns the concept from a handful of samples — while any classical learner that matched it would have to solve discrete log, a problem believed intractable. This studio builds that construction end-to-end and lets you watch the separation appear.',

    researchQuestion:
      'How does the discrete-log feature map turn a classically-hard concept into a large-margin, linearly-separable one in a quantum kernel’s feature space, why can no efficient classical learner match it, and does the advantage survive finite-shot kernel estimation and finite training data?',

    background: [
      { title: 'Kernel methods & feature maps', body: 'A kernel machine never touches the feature space directly: it only needs the kernel K(x,y) = ⟨φ(x)|φ(y)⟩, the similarity of two data points once mapped by φ. If φ makes the classes linearly separable with a wide margin, a support-vector machine learns them from few samples. The whole game is finding a φ whose kernel is both meaningful and efficiently computable.' },
      { title: 'The quantum kernel', body: 'A quantum feature map encodes x into a state |φ(x)⟩ prepared by a circuit, and estimates K(x,y) = |⟨φ(x)|φ(y)⟩|² on hardware with a SWAP test or an inversion test — a fidelity read from measurement counts. This is a kernel a classical computer may be unable to evaluate, which is where a genuine advantage can live.' },
      { title: 'The discrete-log construction', body: 'Take a prime p and a primitive root g, so every x ∈ ℤ_p× has a unique discrete log log_g(x) ∈ {0,…,p−2}. The concept is a half-interval: y(x) = +1 iff (log_g(x) − s) mod (p−1) < (p−1)/2. In the log coordinate this is trivially separable; in the raw x coordinate it looks like noise, because computing log_g is exactly the discrete-log problem.' },
      { title: 'Why the kernel separates', body: 'The feature map superposes the coset {x·gⁱ : i = 0…d−1} — a width-d interval in the log domain. The overlap of two such intervals is a tent function of their cyclic log-distance, so the kernel is large exactly when two points are close in discrete log. That geometry aligns with the half-interval concept, giving the SVM a provable margin.' },
      { title: 'Rigorous vs heuristic advantage', body: 'The classical lower bound is the crux: any classical learner reaching the quantum accuracy on this family could be turned into an efficient discrete-log solver, contradicting a standard cryptographic assumption. Because the guarantee is a reduction to a hard problem — not a benchmark win — the speed-up is provable, and because it tolerates estimation noise, it is robust.' },
    ],

    keyConcepts: [
      'Quantum feature maps & kernels', 'Discrete logarithm problem', 'Kernel SVM / large margin',
      'Generalization & sample complexity', 'Finite-shot kernel estimation', 'Provable vs heuristic advantage',
    ],

    literature: [
      {
        title: 'A rigorous and robust quantum speed-up in supervised machine learning',
        authors: 'Liu, Arunachalam & Temme', year: 2021, arxiv: '2010.02174',
        contribution: 'Constructed the discrete-log feature map and proved an end-to-end, noise-robust classical–quantum learning separation.',
        why: 'The paper this studio reproduces — the first supervised-learning problem with a provable quantum advantage.',
      },
      {
        title: 'Supervised learning with quantum-enhanced feature spaces',
        authors: 'Havlíček, Córcoles, Temme, Harrow, Kandala, Chow, Gambetta', year: 2019, arxiv: '1804.11326',
        contribution: 'Introduced quantum feature maps and the quantum kernel SVM, estimating kernels from measurement overlaps on hardware.',
        why: 'The template for the kernel machine used here — the practical method the provable construction is built on.',
      },
      {
        title: 'Quantum machine learning',
        authors: 'Biamonte, Wittek, Pancotti, Rebentrost, Wiebe, Lloyd', year: 2017, arxiv: '1611.09347',
        contribution: 'Survey framing where quantum advantage in learning could and could not appear.',
        why: 'Context for why a *proven* separation was such a landmark against a field of heuristic claims.',
      },
      {
        title: 'Power of data in quantum machine learning',
        authors: 'Huang, Broughton, Mohseni, Babbush, Boixo, Neven, McClean', year: 2021, arxiv: '2011.01938',
        contribution: 'Showed classical models with data can match many quantum kernels, sharpening when advantage really survives.',
        why: 'The counterpoint — it makes precise how special the discrete-log construction has to be to keep its edge.',
      },
    ],

    experimentControls: [
      { name: 'Prime p', options: '127 · 257 · 521 · 1031', effect: 'Sets the group ℤ_p× and its order p−1 — the effective problem size. Larger p makes the classical discrete log harder and the Hilbert space bigger.' },
      { name: 'Feature interval d', options: '8 → (p−1)/2', effect: 'Width of the log-domain coset the feature map superposes. It sets the tent-kernel bandwidth: too small and points look dissimilar, too large and classes blur.' },
      { name: 'Concept shift s', options: '0 → p−2', effect: 'Where the hidden half-interval starts in the log domain — the secret defining the labels. Changing it re-labels the same points.' },
      { name: 'Training points', options: '8 – 128', effect: 'Size of the labelled sample. The learning curve traces how quickly the quantum kernel generalizes as this grows.' },
      { name: 'Shots / kernel entry', options: '∞ (exact) · 4096 – 64', effect: 'SWAP-test shot budget per kernel value. Fewer shots add Binomial noise to each fidelity — the robustness stress test.' },
    ],

    analysisNotes:
      'Two readings carry the result. First the Gram matrices: ordered by label, the quantum kernel shows two bright diagonal blocks (within-class similarity high, cross-class low) while the classical RBF kernel on raw x is uniformly structureless — the visual signature of a kernel that has, or has not, decoded the concept. Second the learning curve: quantum test accuracy climbs toward 1 with a sample size that scales only polynomially in log p, whereas the classical learner is pinned at 50%. Turning shots down blurs the quantum kernel but the block structure — large kernel values — survives, so accuracy degrades gracefully: the separation is robust, not brittle.',

    publishedComparison: {
      rows: [
        { metric: 'Concept class', sim: 'half-interval in log domain (this studio)', published: 'discrete-log half-space (Liu 2021)' },
        { metric: 'Quantum learner', sim: 'kernel SVM → ~99% test acc.', published: 'poly(log p) samples, high accuracy w.h.p.' },
        { metric: 'Classical learner', sim: '≈ 50% (no signal in raw x)', published: 'no efficient classical learner beats chance (under DLP)' },
        { metric: 'Robustness', sim: 'accuracy holds under finite-shot noise', published: 'speed-up provably robust to estimation error' },
      ],
      discussion:
        'This studio computes discrete logs by brute force (feasible only because p is small) and models the quantum kernel by its exact tent overlap plus Binomial shot noise, rather than running the full SWAP-test circuit. What it reproduces faithfully is the logic that matters: the concept is trivial in the log domain and scrambled in the raw domain, the quantum kernel recovers the log-domain geometry and separates the classes, and the classical kernel cannot. The one thing it cannot show is the asymptotic hardness itself — at these primes a classical machine *can* still cheat by computing the log; the separation is a proven statement about the large-p limit.',
    },

    openProblems: [
      'Is there a *natural* dataset — not an engineered cryptographic one — with a provable quantum-kernel advantage, or is hardness-by-construction the only route?',
      'The "power of data" results show classical models with training data can match many quantum kernels. Exactly which feature maps keep an advantage once the classical learner is allowed data?',
      'How does the discrete-log kernel degrade under realistic hardware noise (not just shot noise) — depolarizing channels, readout error, limited connectivity?',
      'Can the sample- and time-complexity guarantees be extended from binary classification to multiclass, regression, or generative tasks?',
      'Are there feature maps with a provable advantage that are also expressible and trainable — avoiding the barren-plateau and concentration problems of generic quantum kernels?',
    ],

    references: [
      { cite: 'Liu, Arunachalam & Temme, A rigorous and robust quantum speed-up in supervised machine learning (2021)', arxiv: '2010.02174' },
      { cite: 'Havlíček et al., Supervised learning with quantum-enhanced feature spaces (2019)', arxiv: '1804.11326' },
      { cite: 'Schuld & Killoran, Quantum machine learning in feature Hilbert spaces (2019)', arxiv: '1803.07128' },
      { cite: 'Huang et al., Power of data in quantum machine learning (2021)', arxiv: '2011.01938' },
      { cite: 'Kübler, Buchholz & Schölkopf, The inductive bias of quantum kernels (2021)', arxiv: '2106.03747' },
    ],
  },

  'pulse-level-drag-control': {
    slug: 'pulse-level-drag-control',
    level: 'research',
    levelLabel: 'Research',
    tag: 'Pulse Control',
    title: 'Pulse-Level Optimal Control: DRAG and Leakage-Suppressed High-Fidelity Gates',
    estimate: 'Open-ended',
    tools: ['pulse-studio', 'leakage-benchmark-lab'],

    overview:
      'Every gate on a superconducting quantum computer is, underneath, a shaped microwave pulse — and the transmon it drives is not a clean two-level system. Just above the qubit states |0⟩ and |1⟩ sits a third level |2⟩, separated only by the small, negative anharmonicity Δ. Drive the qubit fast and the pulse is spectrally broad enough to also excite the 1↔2 transition, leaking population out of the computational subspace; drive it slowly to avoid that and the gate sits exposed to T1/T2 decoherence. DRAG (Derivative Removal by Adiabatic Gate) escapes the dilemma: keep the fast Gaussian on the in-phase channel and add a quadrature pulse proportional to its time derivative, which cancels the leakage to first order in 1/Δ at no extra gate time. This studio builds the qutrit model, integrates the Schrödinger equation under the shaped pulse, and lets you watch |2⟩ fill and empty as you tune the DRAG coefficient — then benchmarks the resulting gate against a plain Gaussian and a GRAPE-style numerical optimum.',

    researchQuestion:
      'How does adding a derivative-shaped quadrature pulse cancel leakage into |2⟩ to first order in the anharmonicity, what DRAG coefficient minimises the leakage-corrected gate error, and where does the resulting error trade off against decoherence to set the optimal gate duration?',

    background: [
      { title: 'The transmon is a qutrit', body: 'A transmon is a weakly anharmonic oscillator. In the frame rotating at the qubit frequency, the third level |2⟩ sits at detuning Δ (the anharmonicity, ~ −200 to −450 MHz). The drive couples 0↔1 and 1↔2 with matrix elements 1 and √2, so any pulse that rotates the qubit also weakly addresses the leakage transition.' },
      { title: 'Why fast pulses leak', body: 'A gate of duration t_g has a spectral width ~ 1/t_g. When that width becomes comparable to |Δ|, the pulse has appreciable amplitude at the 1↔2 frequency and drives population into |2⟩. Leakage scales roughly as (Ω/Δ)², so halving the gate time (doubling the Rabi rate Ω) quadruples it — the core problem for fast gates.' },
      { title: 'The DRAG idea', body: 'Motzoi, Gambetta, Rebentrost & Wilhelm (2009) showed the leakage can be cancelled by an adiabatic frame transformation. Its effect is simple to implement: drive the in-phase quadrature with the Gaussian envelope I(t) and the orthogonal quadrature with Q(t) = β·İ(t)/Δ, the scaled derivative. To first order in 1/Δ the quadrature term destructively cancels the amplitude accumulating in |2⟩.' },
      { title: 'What DRAG optimises', body: 'The single coefficient β trades off two errors: leakage (population left in |2⟩) and a phase error on the qubit from the virtual excursion through |2⟩. The classic analysis gives an optimum near β = −λ with λ = 0.5, where the leakage-corrected average gate fidelity is maximised — a value this studio reproduces by direct simulation rather than assuming it.' },
      { title: 'DRAG vs GRAPE', body: 'DRAG is an analytic, first-order pulse: one derivative term, no optimisation loop, which is why it is the default on real hardware. GRAPE (GRadient Ascent Pulse Engineering) instead numerically optimises a free, piecewise-constant pulse to maximise fidelity. It can beat DRAG when the anharmonicity is small or the gate is pushed so short that first-order cancellation is no longer enough — at the cost of a calibration-heavy numerical search.' },
    ],

    keyConcepts: [
      'Weakly anharmonic transmon / qutrit', 'Leakage out of the computational subspace',
      'DRAG derivative pulse shaping', 'Leakage-corrected average gate fidelity',
      'Randomized benchmarking', 'GRAPE optimal control', 'Coherence vs speed trade-off',
    ],

    literature: [
      {
        title: 'Simple pulses for elimination of leakage in weakly nonlinear qubits',
        authors: 'Motzoi, Gambetta, Rebentrost & Wilhelm', year: 2009, arxiv: '0901.0534',
        contribution: 'Introduced DRAG: a derivative-shaped quadrature pulse that cancels leakage to first order in the anharmonicity, enabling much faster gates.',
        why: 'The paper this studio reproduces — the shaping scheme behind almost every single-qubit gate on transmon hardware.',
      },
      {
        title: 'Analytic control methods for high-fidelity unitary operations in a weakly nonlinear oscillator',
        authors: 'Gambetta, Motzoi, Merkel & Wilhelm', year: 2011, arxiv: '1011.1949',
        contribution: 'Extended DRAG with the detuning / higher-order corrections and framed it as an adiabatic expansion in 1/Δ.',
        why: 'The rigorous version of the DRAG correction, including the phase-error term the coefficient β also controls.',
      },
      {
        title: 'Optimal control of coupled spin dynamics: design of NMR pulse sequences by gradient ascent (GRAPE)',
        authors: 'Khaneja, Reiss, Kehlet, Schulte-Herbrüggen & Glaser', year: 2005, arxiv: 'physics/0410262',
        contribution: 'The GRAPE algorithm — gradient-based numerical optimisation of piecewise-constant control pulses for a target unitary.',
        why: 'The numerical-optimal-control baseline this studio compares DRAG against.',
      },
      {
        title: 'Scalable and robust randomized benchmarking of quantum processes',
        authors: 'Magesan, Gambetta & Emerson', year: 2011, arxiv: '1009.3639',
        contribution: 'Established randomized benchmarking: an exponential survival decay whose rate gives the average error per Clifford, insensitive to state-prep and measurement error.',
        why: 'The measurement protocol used in the benchmark lab to read gate error off a decay curve.',
      },
    ],

    experimentControls: [
      { name: 'Anharmonicity Δ/2π', options: '−200 · −270 · −330 · −450 MHz', effect: 'The |2⟩ detuning. Smaller |Δ| means the leakage transition is closer to resonance, so leakage is worse and DRAG matters more.' },
      { name: 'Gate time t_g', options: '6 – 60 ns', effect: 'Pulse duration. Shorter gates have a broader spectrum and leak more (coherent error up) but suffer less decoherence — the two sides of the trade-off.' },
      { name: 'DRAG coefficient β', options: '−1.5 → 1.5', effect: 'Amplitude of the derivative quadrature pulse Q = β·İ/Δ. Sweeps through zero (plain Gaussian) to the leakage-cancelling optimum near β ≈ −0.5.' },
      { name: 'Coherence T1', options: '10 – 150 µs', effect: 'Relaxation time (with T2 ≈ 1.3 T1). Sets the decoherence error that grows with gate time and fixes where the optimal gate length sits.' },
    ],

    analysisNotes:
      'Three readings tell the story. The population dynamics: starting from |0⟩, the |2⟩ population swells during the pulse and, without DRAG, leaves a residue; at the optimal β the quadrature drive returns that amplitude to the qubit and the gate ends cleanly. The β sweep: both leakage and leakage-corrected gate error trace a sharp V with a minimum near β ≈ −0.5, quantifying the DRAG prescription rather than assuming it. The gate-time curve: total error is the sum of a coherent part (leakage, falling as the gate lengthens) and a decoherence part (rising with time), so it is U-shaped — DRAG and GRAPE flatten the coherent side and pull the optimum to shorter, faster gates. GRAPE edges below DRAG only where first-order cancellation runs out: small anharmonicity or very short gates.',

    publishedComparison: {
      rows: [
        { metric: 'Model', sim: '3-level transmon, RWA, RK4 Schrödinger (this studio)', published: 'multi-level transmon, full time-dependent control (Motzoi 2009)' },
        { metric: 'Optimal DRAG β', sim: 'β* ≈ −0.5 found by direct simulation', published: 'β = −λ, λ = 0.5 (leakage + phase optimum)' },
        { metric: 'Error reduction', sim: '~10²–10³× lower gate error vs plain Gaussian', published: 'order-of-magnitude leakage suppression at fixed gate time' },
        { metric: 'DRAG vs GRAPE', sim: 'GRAPE ≲ DRAG, gap opens at short t_g / small |Δ|', published: 'first-order DRAG near-optimal except in strong-driving regime' },
      ],
      discussion:
        'This studio integrates a three-level (qutrit) transmon in the rotating-wave approximation — the minimal model in which leakage exists — and scores gates with the leakage-corrected Pedersen average gate fidelity, optimised over a free virtual-Z frame (which is exact and cost-free on hardware). It faithfully reproduces the mechanism and the β ≈ −0.5 optimum, and the correct qualitative trade-offs against decoherence and gate time. What it does not include: counter-rotating terms beyond the RWA, higher transmon levels above |2⟩, coloured 1/f dephasing noise, and crosstalk — all of which a hardware calibration must confront and which shift the exact optimum. The "GRAPE" here optimises the two dominant pulse parameters rather than a fully free waveform, so it lower-bounds what a real GRAPE could achieve.',
    },

    openProblems: [
      'DRAG cancels leakage to first order in 1/Δ. What is the best achievable gate time before higher-order and counter-rotating effects dominate, and can analytic pulses reach it?',
      'Leakage that does escape the subspace is especially damaging to quantum error correction. How should pulse design trade total error against the leakage fraction specifically?',
      'Two-qubit gates (cross-resonance, tunable couplers) have their own leakage channels. How far do DRAG-style derivative corrections generalise to entangling gates?',
      'Real devices drift. Can DRAG coefficients be kept calibrated online — via reinforcement learning or fast RB feedback — without a full re-optimisation?',
      'GRAPE and DRAG optimise a closed-system unitary. What is the right objective when T1/T2 noise, readout, and crosstalk are included from the start, and does it change the optimal shape?',
    ],

    references: [
      { cite: 'Motzoi, Gambetta, Rebentrost & Wilhelm, Simple pulses for elimination of leakage in weakly nonlinear qubits (2009)', arxiv: '0901.0534' },
      { cite: 'Gambetta, Motzoi, Merkel & Wilhelm, Analytic control methods for high-fidelity unitary operations (2011)', arxiv: '1011.1949' },
      { cite: 'Khaneja et al., Optimal control of coupled spin dynamics (GRAPE) (2005)', arxiv: 'physics/0410262' },
      { cite: 'Magesan, Gambetta & Emerson, Scalable and robust randomized benchmarking (2011)', arxiv: '1009.3639' },
      { cite: 'Chow et al., Optimized driving of superconducting artificial atoms for improved single-qubit gates (2010)', arxiv: '0906.2699' },
    ],
  },
}

export function getResearchWorkspace(slug) {
  return WORKSPACES[slug] || null
}

export function isResearchWorkspace(slug) {
  return Boolean(WORKSPACES[slug])
}
