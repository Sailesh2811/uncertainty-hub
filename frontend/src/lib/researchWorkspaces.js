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

    // Studio 19. Numerics: lib/research/surfaceCode.js (toric code, code
    // capacity, MWPM / union-find / greedy, sweeps, the surgery cost model) and
    // lib/research/latticeSurgery.js (the logical-level protocol). The studio
    // values in publishedComparison come from seeded runs of that module; the
    // reproduction bands are pinned in surfaceCode.test.js.
    overview:
      'A surface code stores one logical qubit in many physical qubits and protects it by measuring local parity checks, called stabilisers, over and over. Below a threshold error rate, a bigger code protects better; above it, a bigger code only adds more places for errors. This studio lets you measure that threshold yourself, on the toric code (the surface code on a torus) with three decoders and three noise models, then shows how two protected qubits can run a CNOT without being touched directly: lattice surgery. The noise here is the idealised code-capacity model, so the thresholds are about ten times higher than on hardware, and the studio says so next to every number. On real chips, Google first saw a distance-5 code beat a distance-3 one, by a few percent, in 2023, and in 2024 showed each step of two in distance dividing the logical error rate by 2.14.',

    researchQuestion:
      'Below what physical error rate does a larger surface code protect a logical qubit better, how fast does that protection grow, and what does a logical CNOT between two protected qubits cost?',

    background: [
      { title: 'Stabilisers and syndromes', body: 'The toric code puts a qubit on every edge of an L by L grid wrapped into a torus, 2L^2 qubits in all. Each face carries a Z-type check (the product of Z on its four edges) and each vertex an X-type check. The logical states are the ones every check leaves alone. An X error on one edge flips the two face checks beside it; those flipped checks are the syndrome, and each one is a defect. Measuring the checks reveals where errors are without revealing the logical state.' },
      { title: 'Distance and logical errors', body: 'A chain of errors whose two ends meet again has no defects. If the closed chain winds round the torus, it acts on the logical qubit and no check can see it: that is a logical error. The shortest such chain has L errors, so the code distance is d = L, and any \\lfloor (d-1)/2 \\rfloor errors can be corrected. A planar rotated patch of the same distance needs d^2 data qubits and d^2-1 check qubits.' },
      { title: 'Decoders', body: 'A decoder guesses a correction from the defects. Minimum-weight perfect matching (MWPM) pairs the defects so the total path length is smallest, which is the most likely explanation when errors are independent and rare; its run time grows like the cube of the number of defects. Union-find grows a cluster round each defect until every cluster holds an even number of them, then corrects inside the clusters, in almost linear time. Greedy pairs the closest two defects and repeats. A logical error happens when error plus correction winds the torus.' },
      { title: 'Threshold and the suppression factor', body: 'Below the threshold p_{th} the logical error rate falls with distance roughly as p_L \\approx A(p/p_{th})^{(d+1)/2}, so each step of two in distance divides it by \\Lambda \\approx p_{th}/p. The threshold is where the curves for different d cross. It depends on the noise model: with errors only on data qubits and perfect checks (code capacity), MWPM reaches 10.3%; with faulty gates and measurements (circuit-level noise), it is about 0.57% to 1%.' },
      { title: 'Lattice surgery', body: 'Two patches can be merged along a shared boundary for d rounds of checks and then split again. A merge measures the joint parity Z_L Z_L or X_L X_L of the two logical qubits, which says whether they agree, never what either one is. With an ancilla patch in |+\\rangle, a Z_L Z_L merge, an X_L X_L merge and a readout of the ancilla make a logical CNOT, up to Pauli corrections known from the three outcomes.' },
    ],

    keyConcepts: [
      'Stabiliser checks and syndromes', 'Code distance and logical operators', 'MWPM, union-find, greedy decoding',
      'Threshold and finite-size crossings', 'Suppression factor Λ', 'Lattice surgery and Pauli corrections',
    ],

    literature: [
      {
        title: 'Fault-tolerant quantum computation by anyons',
        authors: 'A. Yu. Kitaev', year: 2003, arxiv: 'quant-ph/9707021',
        contribution: 'Introduced the toric code: logical qubits stored in the topology of a lattice and protected by local checks. Posted 1997, published in Annals of Physics in 2003.',
        why: 'The code the threshold bench simulates.',
      },
      {
        title: 'Confinement-Higgs transition in a disordered gauge theory and the accuracy threshold for quantum memory',
        authors: 'C. Wang, J. Harrington, J. Preskill', year: 2003, arxiv: 'quant-ph/0207088',
        contribution: 'Mapped toric-code decoding to a random-bond Ising model and located the MWPM threshold for independent bit flips at 10.31%, against about 10.9% for the optimal decoder.',
        why: 'The published value the Reproduce button checks the bench against.',
      },
      {
        title: 'Almost-linear time decoding algorithm for topological codes',
        authors: 'N. Delfosse, N. H. Nickerson', year: 2021, arxiv: '1709.06218',
        contribution: 'The union-find decoder: almost linear run time, with a 9.9% threshold for the toric code under perfect checks and 2.6% with faulty measurements. Posted 2017, published in Quantum in 2021.',
        why: 'The fast decoder in the bench, and the trade between speed and threshold.',
      },
      {
        title: 'Surface codes: Towards practical large-scale quantum computation',
        authors: 'A. G. Fowler, M. Mariantoni, J. M. Martinis, A. N. Cleland', year: 2012, arxiv: '1208.0928',
        contribution: 'A practical account of the planar surface code: check circuits, logical gates and resource estimates, with a circuit-level threshold of about 0.57%.',
        why: 'Where the gap between the code-capacity threshold measured here and a hardware threshold comes from.',
      },
      {
        title: 'Surface code quantum computing by lattice surgery',
        authors: 'D. Horsman, A. G. Fowler, S. Devitt, R. Van Meter', year: 2012, arxiv: '1111.4022',
        contribution: 'Introduced merging and splitting planar patches to perform logical operations with nearest-neighbour checks only. Posted 2011, published in New Journal of Physics in 2012.',
        why: 'The protocol the lattice surgery bench runs.',
      },
      {
        title: 'Suppressing quantum errors by scaling a surface code logical qubit',
        authors: 'Google Quantum AI (R. Acharya et al.)', year: 2023, arxiv: '2207.06431',
        contribution: 'A distance-5 code beat the average distance-3 code: 2.914% against 3.028% logical error per cycle, a suppression factor of about 1.04.',
        why: 'The first sign of scaling on hardware, and the Google 2023 preset in the cost model.',
      },
      {
        title: 'Quantum error correction below the surface code threshold',
        authors: 'Google Quantum AI (R. Acharya et al.)', year: 2025, arxiv: '2408.13687',
        contribution: 'A distance-7 memory at 0.143% logical error per cycle with Λ = 2.14, outliving its best physical qubit by a factor of 2.4, with real-time decoding. Posted 2024, published in Nature in 2025.',
        why: 'The Google 2024 preset in the cost model, and a measured Λ to set beside the one the bench gives.',
      },
    ],

    experimentControls: [
      { name: 'Noise model', options: 'Bit flip, independent X and Z, depolarizing', effect: 'Bit flip has one sector to decode. Independent X and Z has two, each like bit flip. Depolarizing gives X, Y or Z with p/3 each, so each sector sees an error with probability 2p/3.' },
      { name: 'Decoder', options: 'MWPM, union-find, greedy', effect: 'Exact matching, almost linear clustering, or closest pair first. One seed gives every decoder the same errors.' },
      { name: 'Distances', options: '3, 5, 7, 9 (pick at least two)', effect: 'A distance-d torus has 2d² qubits. The crossing of the two largest is the threshold estimate.' },
      { name: 'Physical error rates', options: '4% to 20% in steps of 2%; 1% to 5%; a zoom of 9 points 0.5% apart', effect: 'The wide range finds the crossing, the low range measures the suppression factor, the zoom sharpens the crossing.' },
      { name: 'Precision per point', options: 'Quick, careful, deep', effect: 'A point stops at 200, 1,000 or 5,000 failures, or at 2,000, 20,000 or 100,000 shots, whichever comes first.' },
      { name: 'Seed', options: 'Any whole number', effect: 'Fixes every error pattern, so a run can be repeated exactly.' },
      { name: 'Lattice surgery: input and corrections', options: 'Six fixed inputs or a random state; corrections on or off', effect: 'Checks the protocol on any input and shows what the Pauli corrections fix.' },
      { name: 'Lattice surgery: device, CNOTs, distance', options: 'Google 2023, Google 2024, Λ = 4, Λ = 10; 10^3 to 10^12 CNOTs; d from 3 to 51', effect: 'Turns a suppression factor into qubits, time and the chance an algorithm fails.' },
    ],

    analysisNotes:
      'Each point is failures over shots, with a 1σ Wilson interval. A point with no failures is drawn hollow at the rule-of-three bound 3/n: an upper limit, not a measurement. The threshold estimate is where the curves for the two largest distances cross, found by linear interpolation between the grid points either side; its error is the standard error of the difference between the curves divided by the slope of that difference. Small codes cross a little below the large-d threshold, so d = 5 and 7 give about 9.8% where the limit is 10.3%. Below threshold, \\Lambda is p_L(d)/p_L(d+2) at one p, with an error from the failure counts; the leading-order model predicts \\Lambda \\approx p_{th}/p, about 3.4 at 3%. Everything here is code capacity: errors land once on data qubits and the checks are read perfectly. Faulty measurements need repeated rounds and a decoder that works in space and time, which is why hardware thresholds are near 1%. The lattice surgery cost model is a heuristic: it extrapolates one \\Lambda to every distance and ignores correlated error bursts, routing space and magic states.',

    publishedComparison: {
      rows: [
        { metric: 'MWPM threshold, bit flips, code capacity', sim: '9.8% ± 0.5% (d = 5 and 7), 9.9% ± 0.4% (d = 3 and 5); 6,000 shots a point, seed 7', published: '10.31% in the large-d limit (Wang, Harrington, Preskill 2003)' },
        { metric: 'Union-find threshold, same model', sim: '9.1% ± 0.6% (d = 5 and 7), 9.4% ± 0.3% (d = 3 and 5)', published: '9.9% at large d (Delfosse and Nickerson)' },
        { metric: 'MWPM threshold, depolarizing', sim: '15.2% ± 0.4% (d = 5 and 7)', published: 'about 15.5%: 10.3% × 3/2, since each sector sees errors at 2p/3' },
        { metric: 'Greedy matching threshold', sim: 'about 6% to 7% (d = 3, 5, 7)', published: 'no standard value; well below MWPM' },
        { metric: 'Suppression factor at p = 3%', sim: 'Λ(3→5) = 4.2 ± 0.4, Λ(5→7) = 3.6 ± 0.5', published: 'leading-order model: 10.3% / 3% = 3.4' },
        { metric: 'Hardware, circuit-level noise', sim: 'not modelled', published: 'Λ = 2.14 ± 0.02, 0.143% per cycle at d = 7 (Google 2024)' },
      ],
      discussion:
        'The bench agrees with the code-capacity literature once finite size is accounted for: crossings of small codes sit a little below the asymptotic threshold, which is why the published value is a limit and the bench gives a slightly lower number. Union-find gives up about half a percent of threshold for an almost linear run time, the trade a real-time decoder makes. The hardware row cannot be compared directly: a chip suffers faulty gates, faulty measurements and leakage, which the code-capacity model leaves out, so its threshold is roughly ten times lower. What carries over is the shape: below threshold, each step of two in distance divides the logical error rate by a factor \\Lambda that grows as p falls.',
    },

    openProblems: [
      'Real-time decoding at scale (as of 2026). Google decoded a distance-5 memory in real time in 2024, with 63 µs average latency at a 1.1 µs cycle. Decoding many patches during lattice surgery, where merged patches must be decoded together, is still open.',
      'Correlated errors. Google\'s 2024 repetition codes hit a floor set by rare bursts of correlated errors, about once an hour. How to detect, decode and suppress such bursts, which no distance removes, is unsolved.',
      'Overhead. High-rate qLDPC codes such as IBM\'s gross code (Bravyi et al. 2024, 12 logical qubits in 288 physical) need far fewer qubits than the surface code, but fast logical gates on them are an open problem. See the qLDPC studio.',
      'Magic states and scheduling. Magic state cultivation (Gidney, Shutty, Jones 2024) makes a T state cost about as much as a lattice-surgery CNOT. How best to lay out and schedule patches, merges and magic states for a real algorithm is open.',
      'Lattice surgery on hardware. A distance-3 surface code has been split into two logical qubits on a 17-qubit device (ETH Zurich and PSI, 2025), protected against bit flips only. A logical CNOT between full surface-code patches with error suppression growing with distance has not yet been shown.',
      'Biased noise. Codes tailored to hardware where one error type dominates, such as the XZZX surface code (Bonilla Ataides et al. 2021), have higher thresholds under biased noise. Whether real devices keep enough bias through their gates is an open question.',
    ],

    references: [
      { cite: 'Dennis, Kitaev, Landahl, Preskill, Topological quantum memory (J. Math. Phys., 2002)', arxiv: 'quant-ph/0110143' },
      { cite: 'Higgott, PyMatching: a Python package for decoding quantum codes with minimum-weight perfect matching (2021)', arxiv: '2105.13082' },
      { cite: 'Bravyi, Cross, Gambetta, Maslov, Rall, Yoder, High-threshold and low-overhead fault-tolerant quantum memory (Nature, 2024)', arxiv: '2308.07915' },
      { cite: 'Gidney, Shutty, Jones, Magic state cultivation: growing T states as cheap as CNOT gates (2024)', arxiv: '2409.17595' },
      { cite: 'Bonilla Ataides, Tuckett, Bartlett, Flammia, Brown, The XZZX surface code (Nat. Commun., 2021)', arxiv: '2009.07851' },
      { cite: 'Realizing lattice surgery on two distance-three repetition codes with superconducting qubits (ETH Zurich and PSI, 2025)', arxiv: '2501.04612' },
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

    // Studio 20. Numerics: lib/research/rcsXeb.js (circuits, Pauli-error
    // trajectories, XEB, the cut spoofer, Porter-Thomas, Renyi-2 entanglement)
    // and lib/research/xebBench.js (sweeps, fits, export). The circuit is
    // checked against Qiskit and the trajectories against an exact Aer density
    // matrix in rcsXeb.test.js; the studio values below come from seeded runs.
    overview:
      'Random circuit sampling (RCS) is the task behind the first claims of quantum computational advantage: run a random circuit, collect bitstrings, and score them with linear cross-entropy benchmarking (XEB), which compares the samples with the ideal output probabilities. Google\'s 53-qubit Sycamore scored about 0.2% in 2019, and larger runs followed on Zuchongzhi and on Google\'s 67-qubit chip. The argument has two halves: XEB is taken as an estimate of the circuit\'s fidelity, and matching that score is assumed to need an expensive classical simulation. This studio tests both halves on circuits small enough to simulate exactly. Its noisy device inserts real Pauli errors into the circuit, so the true fidelity is known and XEB can be checked against it, and a cheap classical spoofer is scored on the same circuits. The circuits are on a line, which keeps them classically easy at any size, and the studio says why.',

    researchQuestion:
      'Does linear XEB measure the fidelity of a noisy random circuit, how deep must the circuit be before its output is hard to guess, and what can a cheap classical sampler score?',

    background: [
      { title: 'Random circuits', body: 'Each cycle applies a Haar-random single-qubit gate to every qubit and then CZ gates on alternating neighbouring pairs; a last layer of single-qubit gates comes before measurement. Here the qubits sit on a line. Sycamore used a 2D grid of 53 qubits and different two-qubit gates, and its circuits had 1,113 single-qubit and 430 two-qubit gates at 20 cycles.' },
      { title: 'Linear XEB', body: 'For samples x and ideal probabilities p, the raw linear XEB is 2ⁿ⟨p(x)⟩ − 1. A perfect sampler gives 2ⁿΣp² − 1, about 1 once the output is spread out; a uniform sampler gives 0. The normalised form divides by 2ⁿΣp² − 1, so a perfect sampler scores exactly 1 at any depth. Under some noise models XEB equals the fidelity, the overlap of the noisy state with the ideal one.' },
      { title: 'Porter-Thomas and anti-concentration', body: 'For a Haar-random state the rescaled probabilities y = 2ⁿp follow the exponential law e⁻ʸ, called Porter-Thomas. Then Z = 2ⁿΣp² is about 2, and no bitstring carries much more than its share: the output anti-concentrates. Shallow circuits have Z far above 2 and a few likely strings, which a classical guesser can exploit. In one dimension the excess Z − 2 shrinks by a fixed factor per cycle and grows with n, so the depth needed grows like log n.' },
      { title: 'Noise and the digital error model', body: 'A gate with Pauli error e applies a random X, Y or Z (or one of 15 two-qubit Paulis) with probability e. The digital error model predicts the circuit fidelity as the product of (1 − e) over every gate and every readout. Google found measured XEB within 10 to 20% of this model. The model ignores where an error happens: an error that has not spread through the circuit by the time of measurement leaves the samples partly correlated with the ideal output, which XEB counts.' },
      { title: 'Classical cost', body: 'Exact simulation stores 2ⁿ amplitudes. Tensor networks do better when entanglement is limited: a matrix product state needs bond dimension at least 2^S across each cut, where S is the entanglement there. On a line S grows by a fixed amount per cycle, so the cost grows with depth, not n. On a 2D grid the cut has about √n qubits, which is why advantage experiments use one. Noise also helps a classical simulator, which only has to match a low fidelity.' },
    ],

    keyConcepts: [
      'Linear cross-entropy benchmarking', 'Digital error model', 'Pauli-error trajectories',
      'Porter-Thomas and anti-concentration', 'Entanglement and MPS cost', 'Spoofing XEB',
    ],

    literature: [
      {
        title: 'Characterizing quantum supremacy in near-term devices',
        authors: 'S. Boixo, S. V. Isakov, V. N. Smelyanskiy, R. Babbush, N. Ding, Z. Jiang, M. J. Bremner, J. M. Martinis, H. Neven', year: 2018, arxiv: '1608.00263',
        contribution: 'Proposed random circuit sampling as a benchmark, introduced cross-entropy benchmarking, and argued from Porter-Thomas statistics that its output is hard to sample classically. Posted 2016, published in Nature Physics in 2018.',
        why: 'The protocol both tools run.',
      },
      {
        title: 'Quantum supremacy using a programmable superconducting processor (supplementary information)',
        authors: 'F. Arute et al. (Google AI Quantum)', year: 2019, arxiv: '1910.11333',
        contribution: 'The supplement to the Nature paper (574, 505). Sycamore, 53 qubits, 20 cycles: measured XEB (2.24 ± 0.21) × 10⁻³ over 10 circuits; mean simultaneous Pauli errors 0.16% (single-qubit), 0.62% (two-qubit), 3.77% (readout); the digital error model agreed with measured XEB within 10 to 20%.',
        why: 'The error rates of the Sycamore preset, the check Reproduce runs, and the 53-qubit extrapolation.',
      },
      {
        title: 'Phase transition in random circuit sampling',
        authors: 'A. Morvan, B. Villalonga, X. Mi et al. (Google Quantum AI)', year: 2024, arxiv: '2304.11119',
        contribution: 'RCS on 67 qubits at 32 cycles, and two transitions: one in depth (the onset of anti-concentration) and one in the error per cycle, beyond which XEB no longer reflects the fidelity of the whole system. Posted 2023, published in Nature in 2024.',
        why: 'The regime in which XEB is a fidelity estimate, which the qubit sweep probes.',
      },
      {
        title: 'Limitations of linear cross-entropy as a measure for quantum advantage',
        authors: 'X. Gao, M. Kalinowski, C.-N. Chou, M. D. Lukin, B. Barak, S. Choi', year: 2024, arxiv: '2112.01657',
        contribution: 'An efficient classical algorithm that drops the gates across a cut reaches 2% to 12% of the experiments\' XEB on one GPU in about two seconds; high XEB does not imply faithful simulation. Posted 2021, published in PRX Quantum in 2024.',
        why: 'The cut spoofer scored on every point in the XEB bench.',
      },
      {
        title: 'A polynomial-time classical algorithm for noisy random circuit sampling',
        authors: 'D. Aharonov, X. Gao, Z. Landau, Y. Liu, U. Vazirani', year: 2023, arxiv: '2211.03999',
        contribution: 'With a constant error rate per gate and anti-concentrating circuits, noisy RCS can be sampled classically in polynomial time, so it cannot give a scalable advantage. The algorithm is not practical and does not address today\'s finite-size experiments. STOC 2023.',
        why: 'Why noise, not only size, decides whether an RCS experiment is hard.',
      },
      {
        title: 'Random quantum circuits anti-concentrate in log depth',
        authors: 'A. M. Dalzell, N. Hunter-Jones, F. G. S. L. Brandão', year: 2022, arxiv: '2011.12277',
        contribution: 'Proved that random circuits anti-concentrate in depth Θ(log n), in 1D and with long-range gates. Posted 2020, published in PRX Quantum in 2022.',
        why: 'The result the scrambling lab\'s Reproduce sweep checks.',
      },
      {
        title: 'Solving the sampling problem of the Sycamore quantum circuits',
        authors: 'F. Pan, K. Chen, P. Zhang', year: 2022, arxiv: '2111.03011',
        contribution: 'A tensor-network method generated one million uncorrelated samples of Sycamore\'s 53-qubit, 20-cycle circuits with fidelity about 0.0037, in about 15 hours on 512 GPUs. Published in Physical Review Letters in 2022.',
        why: 'The classical side of the 2019 claim: a better algorithm matched the score.',
      },
      {
        title: 'Strong quantum computational advantage using a superconducting quantum processor',
        authors: 'Y. Wu et al. (USTC)', year: 2021, arxiv: '2106.14734',
        contribution: 'RCS on the 66-qubit Zuchongzhi processor with 56 qubits and 20 cycles.',
        why: 'An independent platform; the 2024 Zuchongzhi 3.0 run reached 83 qubits at 32 cycles (arXiv 2412.11924).',
      },
    ],

    experimentControls: [
      { name: 'XEB bench: error rates', options: 'Sycamore 2019 (0.16%, 0.62%, readout 3.77%), noisier chip (0.4%, 2%, no readout error), custom (up to 2%, 5%, 8%)', effect: 'Per-gate Pauli error probabilities and the readout flip probability.' },
      { name: 'XEB bench: noise model', options: 'Pauli errors in the circuit, global white noise', effect: 'Pauli errors act inside the circuit, one trajectory at a time, and the true fidelity is recorded. White noise mixes the ideal output with the uniform one, so XEB returns its input.' },
      { name: 'XEB bench: sweep', options: 'Depth 2 to 24 at n = 4 to 12; or n = 4 to 12 at depth 2 to 24', effect: 'Each point runs over 4 random circuits.' },
      { name: 'XEB bench: precision and seeds', options: '300, 1,200 or 4,000 trajectories of 8 shots; error seed; circuit seed', effect: 'Error bars are standard errors over trajectories. One error seed gives every setting the same draws.' },
      { name: 'Scrambling lab: one circuit', options: 'n = 4 to 12, depth 1 to 24, new circuit', effect: 'Shows the exact output distribution against Porter-Thomas, Z, and the entanglement across the middle.' },
      { name: 'Scrambling lab: sweep', options: 'Sizes n = 4 to 12, 10, 20 or 50 circuits a point, seed', effect: 'Averages Z and S₂ over circuits at depths 1 to 24, and fits the excess Z.' },
    ],

    analysisNotes:
      'In the XEB bench each trajectory runs the circuit with its own random errors, is sampled 8 times, and scored with the normalised XEB against its circuit\'s ideal distribution. The XEB error bar is the standard error over trajectories, because shots within one trajectory are correlated. The true fidelity is the mean overlap of each trajectory\'s state with the ideal state, times the chance that no bit flips at readout: what samples can at best show. The digital model is the product of (1 − e) over gates and readouts. The spoofer is scored exactly, so its error bar is the spread over the 4 circuits. In the scrambling lab, Z and S₂ are averaged over circuits; the excess Z − Z_Haar is fitted as A·λ^d over the points more than three standard errors above zero, and the depth where the fit reaches 5% of the Haar value is the anti-concentration depth. S₂ is the Rényi-2 entropy across the middle, a lower bound on the entanglement that sets a matrix product state\'s bond dimension. Everything here is a line of at most 12 qubits; the hard regime of the real experiments is out of reach by design.',

    publishedComparison: {
      rows: [
        { metric: 'XEB against the digital model, Sycamore error rates', sim: 'XEB 6% to 17% above the model at n = 8, depths 2 to 24 (1,200 trajectories over 4 circuits a point, seed 1)', published: 'within 10% to 20% (Arute et al. 2019, supplement)' },
        { metric: 'XEB against the true fidelity as n grows, noisier chip, depth 16', sim: 'XEB/F = 0.96 ± 0.05 at n = 4, 1.02 ± 0.09 at n = 8, 1.42 ± 0.15 at n = 10, 1.45 ± 0.19 at n = 12', published: 'XEB reflects fidelity only below a critical error per cycle (Morvan et al. 2024)' },
        { metric: 'Global white noise', sim: 'XEB returns the model value to within its error bar, by construction', published: 'the textbook model; it cannot test XEB' },
        { metric: 'Digital model at Sycamore scale (n = 53, 20 cycles)', sim: '0.151% from the mean simultaneous error rates', published: 'measured (2.24 ± 0.21) × 10⁻³ (Arute et al. 2019)' },
        { metric: 'Cut spoofer, noisier chip, depth 16', sim: '0.114 ± 0.034 at n = 12, against the device\'s 0.125 ± 0.012', published: 'a cut-based algorithm reached 2% to 12% of the experiments\' XEB (Gao et al. 2024)' },
        { metric: 'Anti-concentration', sim: 'excess Z falls ×0.79 to ×0.81 per cycle for n = 6 to 12; its size grows with n (2.2 at n = 6, 9.0 at n = 12); 5% of the Haar value at depth 13 to 22 (20 circuits a point)', published: 'depth Θ(log n) in 1D (Dalzell, Hunter-Jones, Brandão 2022)' },
        { metric: 'Entanglement across the middle', sim: 'S₂ grows by 0.14 to 0.22 bits per cycle for n = 6 to 12, then saturates at the Haar value', published: 'MPS simulation of noisy circuits is cheap when entanglement is limited (Zhou, Stoudenmire, Waintal 2020)' },
      ],
      discussion:
        'At Sycamore\'s error rates the bench agrees with Google\'s finding that XEB tracks the digital model to 10% or 20%. Because this bench also knows the true fidelity, it can see what an experiment cannot: as the chain grows at a fixed error rate, XEB rises above the fidelity. Errors that have not spread across the chain by measurement leave the samples partly correlated with the ideal output, and XEB counts that correlation as fidelity. That is consistent with the weak-noise and strong-noise regimes Morvan et al. describe, though a line of 12 qubits cannot locate their transition. The extrapolation to Sycamore with the mean error rates gives 0.15% against the measured 0.224%; Google\'s own model used per-gate rates. The spoofer shows the other weakness: it never connects the two halves of the chain, yet on a noisy device it scores close to the device itself. None of this is the hard regime, a 2D grid of 50 or more qubits, where the ideal probabilities cannot be computed at all.',
    },

    openProblems: [
      'A durable advantage (as of 2026). Aharonov et al. showed that noisy RCS at a constant error rate is classically easy as n grows; finite-size runs (Google, 67 qubits at 32 cycles; Zuchongzhi 3.0, 83 qubits at 32 cycles) claim classical costs of billions of years. Whether better tensor-network or noise-aware algorithms close that gap is open.',
      'Verification at scale. Scoring XEB needs the ideal probabilities, which cannot be computed for the circuits that matter; experiments extrapolate from simpler, verifiable circuits. A way to certify the hard circuits themselves is open.',
      'A better benchmark than XEB. Gao et al. reached a sizeable fraction of the experimental XEB cheaply. An estimator that tracks fidelity and cannot be spoofed by cutting or truncating the circuit is still sought.',
      'When XEB measures fidelity. Morvan et al. found a transition in the error per cycle beyond which XEB stops reflecting fidelity. Its location for realistic, correlated or non-Pauli noise, and for gate sets other than Sycamore\'s, is open.',
      'A use for RCS. Certified randomness (Liu et al., Nature 2025, on Quantinuum\'s 56-qubit H2) used RCS to produce random bits a client can verify. Whether such protocols stay secure as classical simulation improves is open.',
    ],

    references: [
      { cite: 'Aaronson and Chen, Complexity-theoretic foundations of quantum supremacy experiments (2016)', arxiv: '1612.05903' },
      { cite: 'Pan and Zhang, Simulating the Sycamore quantum supremacy circuits (2021)', arxiv: '2103.03074' },
      { cite: 'Zhou, Stoudenmire, Waintal, What limits the simulation of quantum computers? (Phys. Rev. X, 2020)', arxiv: '2002.07730' },
      { cite: 'Gao et al. (USTC), Establishing a new benchmark in quantum computational advantage with 105-qubit Zuchongzhi 3.0 processor (Phys. Rev. Lett., 2025)', arxiv: '2412.11924' },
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
      'A surface-code patch protects one logical qubit, so a machine with many logical qubits needs many patches. A quantum low-density parity-check (qLDPC) code keeps every check sparse but encodes many logical qubits in one block. Bravyi et al. (2024) built bivariate-bicycle (BB) codes of this kind: the [[144,12,12]] "gross" code stores 12 logical qubits in 144 data qubits plus 144 check qubits, which they estimate is more than 10 times fewer qubits than the surface code at the same error suppression. The price is decoding. Plain belief propagation (BP) often fails on these codes, and the standard fix, BP followed by ordered-statistics decoding (BP+OSD), costs a Gaussian elimination per hard shot. This studio builds toric and BB codes as the same construction, decodes them with BP, BP+OSD-0, BP+OSD-CS and, for toric codes, matching, and lets you measure thresholds, distances, qubit counts and decoder time yourself. Everything is simulated under code-capacity noise (perfect syndromes), and the instrument says so on every chart.',

    researchQuestion:
      'Under code-capacity noise, below what physical error rate does a larger toric or bivariate-bicycle code fail less, how much of that depends on OSD rather than BP, and how many physical qubits does a BB block save against surface-code patches when both sides are counted the same way?',

    background: [
      { title: 'Rate', body: 'A code with $n$ data qubits and $k$ logical qubits has rate $k/n$. A surface-code patch has $k = 1$, so its rate falls like $1/d^2$. A qLDPC code keeps each check acting on a bounded number of qubits (6 here) while $k$ stays large: the [[144,12,12]] code has rate $1/12$, or $1/24$ counting its check qubits too.' },
      { title: 'The bivariate-bicycle construction', body: 'Let $x$ and $y$ be cyclic shifts on an $l \\times m$ torus, and $A$, $B$ sums of three monomials $x^a y^b$. The check matrices are $H_X = [A \\mid B]$ and $H_Z = [B^T \\mid A^T]$. Because $x$ and $y$ commute, $H_X H_Z^T = AB + BA = 0$, so the X and Z checks commute. Then $n = 2lm$ and $k = n - \\mathrm{rank}\\,H_X - \\mathrm{rank}\\,H_Z$. With $A = 1 + x$ and $B = 1 + y$ the same recipe gives the toric code ($k = 2$, $d = L$), which is why this studio can run both families through one decoder.' },
      { title: 'Distance, and how to see it', body: 'The distance $d$ is the weight of the lightest logical operator. Computing it is hard in general; Bravyi et al. used integer programming. A simulation gives an independent check: whenever the decoder leaves a residual that is a logical operator, that residual\'s weight is an upper bound on $d$. Over enough shots the lightest one found is $d$ itself.' },
      { title: 'Belief propagation and degeneracy', body: 'BP passes messages between checks and qubits to estimate, qubit by qubit, how likely each is to be in error. It works well for classical LDPC codes. Quantum codes are degenerate: many different errors differ by a stabiliser and are equally good corrections, so BP\'s qubit-by-qubit estimates can split between them and never settle. On toric codes BP alone fails more often as the code grows.' },
      { title: 'Ordered-statistics decoding', body: 'When BP does not converge, OSD ranks the qubits by BP\'s estimate, takes the most suspicious $\\mathrm{rank}\\,H$ independent columns and solves the syndrome equation on them exactly (OSD-0). OSD-CS then also tries flipping each remaining column and each pair among the first $\\lambda$, keeping the lowest-weight answer. Each call is a Gaussian elimination, roughly cubic in $n$.' },
      { title: 'Code capacity and the circuit-level threshold', body: 'Code capacity means errors on data qubits only and perfect syndrome measurements. It gives thresholds near 10% for the toric code. Real syndrome circuits add measurement errors and errors that spread through the circuit, which lowers the threshold to about 0.7% to 1% for both the surface code and the gross code (Bravyi et al.: 0.8%). This studio does not simulate circuits, so its thresholds must only be compared with other code-capacity numbers.' },
    ],

    keyConcepts: [
      'Encoding rate k/n', 'Bivariate-bicycle construction', 'Toric code as a special case',
      'Belief propagation and degeneracy', 'BP+OSD-0 and OSD-CS', 'Code capacity versus circuit-level noise',
      'Counting physical qubits like for like',
    ],

    literature: [
      {
        title: 'High-threshold and low-overhead fault-tolerant quantum memory',
        authors: 'Bravyi, Cross, Gambetta, Maslov, Rall, Yoder', year: 2024, arxiv: '2308.07915',
        contribution: 'Introduced the bivariate-bicycle codes, including [[72,12,6]], [[108,8,10]] and [[144,12,12]], with a depth-7 syndrome circuit, a 0.8% circuit-level threshold, and an estimate that 288 physical qubits do the work of nearly 3,000 in the surface code (Nature 627, 778).',
        why: 'The codes, polynomials and distances (Table 3) this studio builds, and the qubit count the overhead lab compares against.',
      },
      {
        title: 'Decoding across the quantum low-density parity-check code landscape',
        authors: 'Roffe, White, Burton, Campbell', year: 2020, arxiv: '2005.07016',
        contribution: 'Benchmarked BP+OSD on toric, semi-topological and random qLDPC codes under code-capacity noise: toric thresholds of 9.2% (OSD-0) and 9.9% (OSD-CS, λ = 60), and no threshold for BP alone (Phys. Rev. Research 2, 043423).',
        why: 'The decoder this studio implements (min-sum with α = 1 − 2^−iter, at most n iterations, the combination sweep) and the threshold the Reproduce button checks.',
      },
      {
        title: 'Degenerate quantum LDPC codes with good finite length performance',
        authors: 'Panteleev, Kalachev', year: 2021, arxiv: '1904.02703',
        contribution: 'Proposed BP+OSD for quantum LDPC codes and showed it decodes degenerate codes that BP alone cannot (Quantum 5, 585).',
        why: 'Where the OSD step comes from.',
      },
      {
        title: 'Improved belief propagation is sufficient for real-time decoding of quantum memory',
        authors: 'Müller, Alexander, Beverland, Bühler, Johnson, Maurer, Vandeth', year: 2025, arxiv: '2506.01779',
        contribution: 'Relay-BP: BP with disordered memory strengths, run as a relay of BP instances, outperforms BP+OSD-CS on BB codes under circuit noise with no elimination step, so it suits FPGA or ASIC decoders.',
        why: 'The current answer to the cost the overhead lab measures: OSD is accurate but slow.',
      },
      {
        title: 'Tour de gross: a modular quantum computer based on bivariate bicycle codes',
        authors: 'Yoder et al.', year: 2025, arxiv: '2506.03094',
        contribution: 'An architecture with logical instruction sets for the gross and two-gross codes, estimating an order of magnitude more logical circuit per physical qubit than surface-code architectures.',
        why: 'What a BB memory has to grow into to compute, which this studio does not model.',
      },
      {
        title: 'Demonstration of low-overhead quantum error correction codes',
        authors: 'Wang et al.', year: 2025, arxiv: '2505.09684',
        contribution: 'Ran an [[18,4,4]] bivariate-bicycle code on a 32-qubit superconducting processor with long-range couplers: about 8.9% logical error per logical qubit per cycle.',
        why: 'The first hardware data for a BB code, far above threshold, for scale.',
      },
    ],

    experimentControls: [
      { name: 'Codes', options: 'Toric L = 5, 7, 9 · BB [[72,12,6]], [[108,8,10]], [[144,12,12]]', effect: 'One family per sweep, three sizes as three curves. The Code module also paints and decodes single shots on any one code.' },
      { name: 'Decoder', options: 'BP only · BP+OSD-0 · BP+OSD-CS · MWPM (toric only)', effect: 'Min-sum BP with α = 1 − 2^−iter and up to n iterations; OSD on BP\'s ranking when BP does not converge. MWPM is studio 19\'s blossom matcher on the same toric code.' },
      { name: 'Search depth λ', options: '8 · 20 · 60', effect: 'OSD-CS only: every single flip plus every pair among the first λ unreliable columns.' },
      { name: 'Noise', options: 'One error type · depolarizing', effect: 'Code capacity. One type: each qubit flips with probability p (Roffe et al.\'s channel). Depolarizing: X, Y, Z with p/3 each, decoded as two independent parts with prior 2p/3.' },
      { name: 'Physical error rate', options: '2% to 12% · 8% to 11% · 1% to 5%', effect: 'The grid of p values for the sweep.' },
      { name: 'Precision', options: 'Quick · Careful · Deep', effect: 'A point stops at 100, 500 or 1,500 failures, or at 1,500, 6,000 or 30,000 shots.' },
      { name: 'Seed', options: 'any integer', effect: 'Each point draws from its own stream keyed by (seed, code, p), so two decoders run with one seed see the same errors.' },
      { name: 'Surface distance and budget (overhead lab)', options: 'd from 3 to 25 · 200 to 10,000 qubits', effect: 'Counts n data plus n check qubits per BB block against 2d² − 1 per surface patch, in whole blocks.' },
      { name: 'Decoder comparison (overhead lab)', options: 'p from 1% to 10% · 1,000 to 10,000 shots · λ', effect: 'Decodes every shot with BP, BP+OSD-0 and BP+OSD-CS on the same error and times each step in this browser.' },
    ],

    analysisNotes:
      'The decoder bench plots the block error rate, the chance that any of the $k$ logical qubits is hit, against $p$ on a log scale, with Wilson intervals at one standard deviation. A point with no failures is drawn hollow at the rule-of-three bound $3/N$. A crossing is found by linear interpolation of the difference between two curves; its error is that difference\'s standard error divided by its slope. With only three small codes each adjacent pair is noisy, so the headline uses the smallest against the largest. "Lightest logical seen" is the smallest weight of a residual that was a logical operator, an upper bound on $d$ found by the noise. The overhead lab counts every qubit: $2n$ for a BB block (one ancilla per check) against $2d^2 - 1$ per rotated surface patch. Comparing 144 data qubits with surface patches that include their ancillas gives the old "24 times", which is not like for like. Decoder times are wall clock in your browser, so compare them only with each other. What the model leaves out: measurement errors, the syndrome circuit, correlated and leakage errors, and the connectivity a BB code needs (two of each qubit\'s six partners are far away on the torus).',

    publishedComparison: {
      rows: [
        { metric: 'Toric threshold, BP+OSD-0, one error type', sim: '10.5% ± 0.3% (L = 5 against 9, careful, seed 1)', published: '9.2% ± 0.2%, L = 9 to 15 (Roffe et al., Table III)' },
        { metric: 'Same codes, matching (MWPM)', sim: '10.6% ± 0.3% (L = 5 against 9)', published: '10.3% (Wang, Harrington, Preskill; studio 19 reproduces it)' },
        { metric: 'BP alone on toric codes', sim: 'No crossing: at p = 8% the block error is 0.48, 0.70, 0.88 for L = 5, 7, 9', published: 'No threshold (Roffe et al., Fig. 3)' },
        { metric: 'BB code parameters', sim: 'k = 12, 8, 12 from GF(2) ranks; lightest logical seen 6, 10, 12', published: '[[72,12,6]], [[108,8,10]], [[144,12,12]] (Bravyi et al., Table 3)' },
        { metric: 'Gross code against surface code', sim: '288 against 3,444 qubits at matched d = 12: 12.0 times', published: '288 against nearly 3,000 at equal suppression, p = 0.1%, circuit-level (Bravyi et al., abstract)' },
        { metric: 'Decoder agreement', sim: 'Toric L = 7, p = 8%, OSD-0: 0.1136 ± 0.0018 (30,000 shots)', published: 'ldpc 2.4.1 BpOsdDecoder, same settings: 0.1136 ± 0.0018' },
        { metric: 'Circuit-level threshold', sim: 'Not simulated', published: '0.8% for the gross code (Bravyi et al.)' },
      ],
      discussion:
        'The decoder matches the reference ldpc library to within its error bars on every point checked, so differences from the papers come from the setup, not the code. The toric threshold lands near 10.5% where Roffe et al. found 9.2%: at L = 5 to 9 the curves meet higher than at L = 9 to 15, and matching on the same small codes gives 10.6%, the same as OSD-0. Separating OSD-0 from matching (9.2% against 10.3%) needs the larger codes, which take minutes per point in a browser. BP alone has no threshold, as published. The BB distances in Table 3 are recovered independently, as the weight of the lightest logical residual the noise produced. On qubit count, matched distance gives 12 times and the paper\'s equal-suppression estimate about 10 times. Both are an order of magnitude, half the 24 times that a data-only count suggests. Nothing here is circuit-level, so none of these thresholds can be set beside the 0.8% figure.',
    },

    openProblems: [
      'Real-time decoding (as of 2026). Relay-BP (Müller et al., 2025) beats BP+OSD-CS on BB codes without an elimination step, and FPGA versions are under way. Which ensemble of memory strengths works across noise models, and can a fixed-latency decoder keep up at microsecond cycles for a [[288,12,18]] code?',
      'Connectivity. BB codes need two long-range couplings per qubit. The first hardware run (an [[18,4,4]] code, Wang et al. 2025) is far above threshold. Which platform (long-range couplers, movable neutral atoms, bilayer chips) reaches the gross code\'s 0.65% pseudo-threshold first?',
      'Computing, not only storing. Tour de gross (Yoder et al., 2025) gives logical instruction sets for the gross and two-gross codes. How do their logical error rates and speed compare with lattice surgery once magic-state factories are included?',
      'Finite-size thresholds. This studio\'s toric threshold sits a point above the large-code value. How fast do code-capacity crossings converge for BB families, where codes built from the same polynomials have a k that changes with the torus?',
      'Correlated and leakage noise. How do BP-based decoders, which assume independent errors, degrade under the correlated errors that long-range couplers may bring?',
    ],

    references: [
      { cite: 'Bravyi et al., High-threshold and low-overhead fault-tolerant quantum memory (2024)', arxiv: '2308.07915' },
      { cite: 'Roffe, White, Burton and Campbell, Decoding across the quantum low-density parity-check code landscape (2020)', arxiv: '2005.07016' },
      { cite: 'Panteleev and Kalachev, Degenerate quantum LDPC codes with good finite length performance (2021)', arxiv: '1904.02703' },
      { cite: 'Müller et al., Improved belief propagation is sufficient for real-time decoding of quantum memory (2025)', arxiv: '2506.01779' },
      { cite: 'Yoder et al., Tour de gross: a modular quantum computer based on bivariate bicycle codes (2025)', arxiv: '2506.03094' },
      { cite: 'Wang et al., Demonstration of low-overhead quantum error correction codes (2025)', arxiv: '2505.09684' },
      { cite: 'Panteleev and Kalachev, Quantum LDPC codes with almost linear minimum distance (2022)', arxiv: '2012.04068' },
      { cite: 'Tillich and Zémor, Quantum LDPC codes with positive rate and minimum distance proportional to the square root of n (2014)', arxiv: '0903.0566' },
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
      'In 2023 an IBM team (Kim et al., Nature 618, 500) ran a Trotterized Ising circuit on 127 superconducting qubits and recovered accurate magnetizations by error mitigation rather than error correction. Their method was zero-noise extrapolation (ZNE): learn the device noise as a sparse Pauli-Lindblad model, amplify it on purpose to gains 1, 1.2 and 1.6, and extrapolate back to zero noise. Probabilistic error cancellation (PEC), which inverts the learned noise by random sampling, is the unbiased but more expensive alternative from the same group. Within weeks, tensor-network and Pauli-path methods reproduced the 127-qubit results on classical computers. This studio runs the same circuit on a ring of up to 12 qubits with real Pauli-Lindblad noise inside it, one trajectory at a time, so both mitigation methods have to work for their answer. The exact value comes from a noiseless statevector, which also means nothing here is beyond a laptop: the point is to see what mitigation recovers, what it costs, and what breaks it.',

    researchQuestion:
      'On a noisy Trotterized Ising circuit, how close do zero-noise extrapolation by error amplification and probabilistic error cancellation get to the exact magnetization for the same number of shots, how does that change with depth and error rate, and what happens when the learned noise model is wrong or the error is coherent?',

    background: [
      { title: 'The circuit', body: 'Start in $|0\\ldots0\\rangle$. Each Trotter step applies $R_{ZZ}(\\theta_J) = e^{-i\\theta_J Z_iZ_j/2}$ on every bond, then $R_X(\\theta_h)$ on every qubit. Kim et al. fix $\\theta_J = -\\pi/2$, so each $R_{ZZ}$ costs one CNOT, and sweep $\\theta_h$. The circuit is Clifford, and so classically easy, at $\\theta_h = 0$ and $\\pi/2$. The observable is the magnetization $M_z = \\frac{1}{n}\\sum_q \\langle Z_q \\rangle$.' },
      { title: 'Pauli-Lindblad noise', body: 'Twirling (inserting random Paulis around each layer) turns gate errors into Pauli errors. A sparse Pauli-Lindblad model writes the layer\'s noise as a product of factors $\\rho \\mapsto w_k\\rho + (1 - w_k)P_k\\rho P_k$ with $w_k = (1 + e^{-2\\lambda_k})/2$, one per Pauli $P_k$ on neighbouring qubits. Here each bond has 15 such generators after every $R_{ZZ}$ layer, and the per-gate error sets the rates $\\lambda_k$.' },
      { title: 'ZNE by probabilistic error amplification', body: 'Multiplying every rate by a gain $G \\ge 1$ is easy: add each $P_k$ with the extra rate $(G - 1)\\lambda_k$. Measure at several gains and extrapolate the curve to $G = 0$. A linear fit is biased when the decay is exponential; an exponential fit $A e^{-bG}$ fails where the signal is near zero. Both inherit any error in the learned rates.' },
      { title: 'Probabilistic error cancellation', body: 'Each factor\'s inverse is $(w_k\\rho - (1 - w_k)P_k\\rho P_k)/(2w_k - 1)$, which is not a physical operation but can be sampled: apply $P_k$ with probability $1 - w_k$ and flip the sign of the result. Multiplying by $\\gamma = \\prod_k (2w_k - 1)^{-1} = e^{2\\sum_k\\lambda_k}$ gives an unbiased estimate whose variance is about $\\gamma^2$ times larger. The cost grows exponentially with the total noise in the circuit.' },
      { title: 'What mitigation cannot fix', body: 'Both methods trust the learned model. A model learned 20% low leaves a fifth of the noise uncancelled. A coherent error (an over-rotation that is not twirled) is not a Pauli channel at all, so neither amplification nor cancellation sees it. Quek et al. (2024) show that, in the worst case, any mitigation needs a number of samples exponential in depth.' },
      { title: 'The classical counterpoint', body: 'An expectation value of one qubit after $t$ steps depends only on the gates in its backward light cone. Tindall et al. contracted a tensor network shaped like the device and Begušić and Chan propagated sparse Pauli paths; both matched or beat the 127-qubit experiment on ordinary computers within weeks. Small-angle and near-Clifford circuits are especially easy for such methods.' },
    ],

    keyConcepts: [
      'Trotterized (kicked) Ising circuit', 'Pauli twirling', 'Sparse Pauli-Lindblad noise',
      'Zero-noise extrapolation by error amplification', 'Probabilistic error cancellation and γ²',
      'Model error and coherent error', 'Light cones and classical simulation',
    ],

    literature: [
      {
        title: 'Probabilistic error cancellation with sparse Pauli-Lindblad models on noisy quantum processors',
        authors: 'van den Berg, Minev, Kandala, Temme', year: 2023, arxiv: '2201.09866',
        contribution: 'Learned a sparse Pauli-Lindblad noise model on a superconducting processor, including crosstalk, and inverted it by PEC (Nature Physics 19, 1116).',
        why: 'The noise model and the PEC sampler this studio implements; the same model drives the error amplification in Kim et al.',
      },
      {
        title: 'Error mitigation for short-depth quantum circuits',
        authors: 'Temme, Bravyi, Gambetta', year: 2017, arxiv: '1612.02058',
        contribution: 'Introduced both zero-noise extrapolation and probabilistic error cancellation (Phys. Rev. Lett. 119, 180509).',
        why: 'The two methods compared here.',
      },
      {
        title: 'Digital zero noise extrapolation for quantum error mitigation',
        authors: 'Giurgica-Tiron, Hindy, LaRose, Mari, Zeng', year: 2020, arxiv: '2005.10921',
        contribution: 'Noise scaling by unitary folding and a comparison of linear, polynomial and exponential extrapolation (IEEE QCE 2020).',
        why: 'Why the choice of fit matters: the linear and exponential estimators shown side by side.',
      },
      {
        title: 'Efficient tensor network simulation of IBM\'s Eagle kicked Ising experiment',
        authors: 'Tindall, Fishman, Stoudenmire, Sels', year: 2024, arxiv: '2306.14887',
        contribution: 'A tensor network with the heavy-hex geometry, contracted by belief propagation, reproduced the 127-qubit experiment more accurately than the device (PRX Quantum 5, 010308).',
        why: 'The classical counterpoint: the experiment is a benchmark for mitigation, not evidence of advantage.',
      },
      {
        title: 'Fast classical simulation of evidence for the utility of quantum computing before fault tolerance',
        authors: 'Begušić, Chan', year: 2023, arxiv: '2306.16372',
        contribution: 'Sparse Pauli dynamics simulated the same circuits on a laptop core, faster than the experiment ran, in agreement with its mitigated values.',
        why: 'Why the light cone, not the qubit count, sets the classical cost.',
      },
      {
        title: 'Exponentially tighter bounds on limitations of quantum error mitigation',
        authors: 'Quek, Stilck França, Khatri, Meyer, Eisert', year: 2024, arxiv: '2210.11505',
        contribution: 'Showed that, in the worst case, mitigating noise needs a number of samples exponential in circuit depth, already at shallow depth (Nature Physics 20, 1648).',
        why: 'The general version of the γ² growth the depth sweep shows.',
      },
    ],

    experimentControls: [
      { name: 'Qubits on the ring', options: '6 · 8 · 10 · 12', effect: 'Exact statevector size, 2^n amplitudes. Kim et al. used 127 qubits on heavy hex.' },
      { name: 'Trotter steps / drive angle', options: '1 to 10 steps (bench), 1 to 20 (dynamics) · θh from 0 to π/2', effect: 'The circuit. θJ is fixed at −π/2 as in the experiment.' },
      { name: 'Error per RZZ', options: '0.5% · 1% · 2% (bench), 0 to 3% (dynamics)', effect: 'Spread evenly over the 15 two-qubit Paulis on the bond, after every RZZ layer.' },
      { name: 'Learned noise model', options: 'exact · 20% too low · 25% too high', effect: 'The rates used by error amplification and by PEC. The device always uses the true rates.' },
      { name: 'Coherent over-rotation', options: 'none · 0.05 · 0.1 rad', effect: 'Added to every RZZ angle. Not twirled and not in the learned model.' },
      { name: 'Sweep axis', options: 'drive angle θh (9 points) · Trotter steps (1 to 10)', effect: 'What goes on the x axis. Every method is run at every point.' },
      { name: 'Shots per method per point', options: '2,000 · 8,000 · 32,000', effect: 'The same budget for unmitigated, ZNE (split over gains 1, 1.2, 1.6) and PEC; 4 shots per noise trajectory.' },
      { name: 'Seed', options: 'any integer', effect: 'Each point has its own stream keyed by seed and settings.' },
    ],

    analysisNotes:
      'Every point carries one standard error. The unmitigated and PEC errors are the spread over trajectories; the ZNE errors come from a parametric bootstrap (redraw each gain\'s mean from its standard error and refit, 200 times). The headline is the mean absolute error against the exact value over the sweep, beside the mean standard error and the number of points within two standard errors, because a method can be unbiased and still useless if its error bar is wide. PEC\'s $\\gamma^2$ is printed for each point. Where $M_z$ is near zero, the exponential fit has nothing to fit and is left out rather than forced. What the model leaves out: readout error (Kim et al. mitigated it separately), heavy-hex geometry, non-Markovian and drifting noise, and the cost of learning the model.',

    publishedComparison: {
      rows: [
        { metric: 'Kim et al. Fig. 3a setup: Mz against θh, 5 steps, gains 1, 1.2, 1.6', sim: 'Ring of 12, 1% per RZZ, 8,000 shots per method: unmitigated mean |error| 0.064 (1 of 9 points within 2σ); ZNE exponential 0.024 (σ 0.030, 6 of 7); PEC 0.018 (σ 0.033, 9 of 9)', published: 'ZNE with exponential extrapolation agreed with exact values where those were computable, at 127 qubits (Kim et al., Nature 618, 500, Fig. 3)' },
        { metric: 'Clifford check, θh = 0', sim: 'Exact Mz = 1; unmitigated 0.90', published: 'Clifford circuits used to verify the mitigated values (Kim et al., Fig. 2)' },
        { metric: 'PEC sampling cost', sim: 'γ² = 11 at 12 qubits and 5 steps; 607 at 8 qubits, 10 steps, 2% per RZZ', published: 'γ = exp(2 Σ λ), shots grow as γ² (van den Berg et al.)' },
        { metric: 'Noise model check', sim: 'Trajectories at gains 1, 1.2, 1.6 match an exact Aer density matrix (0.5473, 0.5137, 0.4485 against 0.5497, 0.5142, 0.4504, within 1.5σ)', published: 'Qiskit Aer, same channel, n = 6, 4 steps' },
        { metric: 'A wrongly learned model', sim: 'PEC with the model at half the true rate equals the circuit at gain 0.5 (0.651, against Aer)', published: 'PEC is only as unbiased as its model (van den Berg et al.)' },
        { metric: 'Classical cost', sim: 'Exact statevector of 4,096 amplitudes at n = 12', published: '127-qubit circuits simulated classically by tensor networks and Pauli paths (Tindall et al.; Begušić and Chan)' },
      ],
      discussion:
        'With real noise inside the circuit and the same shots for every method, both mitigation methods remove the bias the raw value carries, and the raw value misses at 8 of 9 drive angles. The price shows in the error bars: ZNE spreads its shots over three gains and extrapolates beyond them, and PEC pays γ² in variance, so at 8,000 shots both are uncertain to about 0.03 where the raw value is uncertain to 0.005. Telling the two methods apart takes many more shots, and on a 12-qubit ring the differences are within error. A model learned 20% low leaves a bias that grows with the noise, and a coherent over-rotation shifts the exact curve itself, which no Pauli model can remove. None of this is a test of quantum advantage: at these sizes the exact answer is a few kilobytes of amplitudes, and the 127-qubit original was simulated classically within weeks.',
    },

    openProblems: [
      'Where does mitigation stop paying (as of 2026)? Quek et al. bound the worst case; for structured circuits like this one, how does the shot count needed for a fixed accuracy grow with depth and error rate? The depth sweep here is a small version of that measurement.',
      'Trusting a result without the exact answer. IBM\'s quantum advantage tracker (launched November 2025) lists mitigated experiments of 56 to 74 qubits whose classical reproduction is contested. What checks, short of an exact answer, should a mitigated value pass?',
      'Learning the noise. How accurately can a sparse Pauli-Lindblad model be learned on 100+ qubits, how fast does it drift, and how does model error turn into bias for ZNE and PEC?',
      'Coherent and non-Markovian errors. Twirling removes coherent error on average, but at a cost in shots. Which errors survive twirling on current hardware, and how large is their bias?',
      'Combining methods. Can error amplification, partial PEC and classical light-cone simulation be combined so that each covers the others\' weaknesses?',
    ],

    references: [
      { cite: 'van den Berg, Minev, Kandala and Temme, Probabilistic error cancellation with sparse Pauli-Lindblad models on noisy quantum processors (2023)', arxiv: '2201.09866' },
      { cite: 'Temme, Bravyi and Gambetta, Error mitigation for short-depth quantum circuits (2017)', arxiv: '1612.02058' },
      { cite: 'Giurgica-Tiron, Hindy, LaRose, Mari and Zeng, Digital zero noise extrapolation for quantum error mitigation (2020)', arxiv: '2005.10921' },
      { cite: 'Tindall, Fishman, Stoudenmire and Sels, Efficient tensor network simulation of IBM\'s Eagle kicked Ising experiment (2024)', arxiv: '2306.14887' },
      { cite: 'Begušić and Chan, Fast classical simulation of evidence for the utility of quantum computing before fault tolerance (2023)', arxiv: '2306.16372' },
      { cite: 'Quek, Stilck França, Khatri, Meyer and Eisert, Exponentially tighter bounds on limitations of quantum error mitigation (2024)', arxiv: '2210.11505' },
      { cite: 'Cai et al., Quantum error mitigation, Reviews of Modern Physics (2023)', arxiv: '2210.00921' },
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
      'Most claimed quantum speed-ups in machine learning are measured on benchmarks. Liu, Arunachalam and Temme (Nature Physics, 2021) gave one that is proved: a classification problem that a kernel method with a quantum-estimated kernel learns, while no efficient classical learner can beat random guessing by more than an inverse polynomial, provided the discrete logarithm is hard. The labels are a half of the cycle of discrete logs, so in the raw data they look random. The proof is about primes with hundreds of digits. This studio builds the same construction for primes up to 2,053, where it fits in a browser, and runs three learners on the same data: the quantum kernel (with the shot noise hardware would add), a generic classical kernel, and the same kernel computed classically from a table of discrete logs. The third one is the honest point: at these sizes a table is cheap, so the separation cannot be seen here, only the parts of the claim that do not depend on size, namely few samples and robustness to shot noise.',

    researchQuestion:
      'On the discrete-log concept class, how many training points and how many shots per kernel entry does the quantum-kernel learner need, does a generic classical learner ever leave chance, and what does a classical learner achieve once it is allowed to compute discrete logs?',

    background: [
      { title: 'The concept class', body: 'Take a prime $p$ and a generator $g$ of $\\mathbb{Z}_p^*$, so every $x$ has a discrete log $\\log_g x$ in $\\{0, \\ldots, p - 2\\}$. With a hidden shift $s$, the label is $y(x) = +1$ when $(\\log_g x - s) \\bmod (p - 1) < (p - 1)/2$ and $-1$ otherwise: half of a cycle in the log coordinate, scattered in the $x$ coordinate.' },
      { title: 'The feature map and its kernel', body: 'The quantum feature map is $|\\phi(x)\\rangle = d^{-1/2}\\sum_{i=0}^{d-1} |x g^i\\rangle$, an interval of $d$ consecutive logs, which a quantum computer prepares in time polynomial in $\\log p$. The kernel $K(x, x\') = |\\langle\\phi(x)|\\phi(x\')\\rangle|^2$ equals $(\\max(0, d - \\delta)/d)^2$, where $\\delta$ is the cyclic distance between the two logs. Points close in log get a large kernel, so the classes separate. The studio uses $d = (p - 1)/4$.' },
      { title: 'Estimating a kernel entry', body: 'Hardware returns each entry from a finite number of shots $R$. The inversion test runs $U(x)^\\dagger U(x\')$ and counts the all-zeros outcome, an estimate with variance $F(1 - F)/R$; Liu et al. use it. A SWAP test gives $P(0) = (1 + F)/2$ and an estimate with variance $(1 - F^2)/R$, which is worse where the kernel is small. The theorem allows additive errors of this kind.' },
      { title: 'The classifier', body: 'Liu et al. train a support vector machine on the estimated kernel. This studio uses kernel ridge regression, which solves $(K + \\lambda I)\\alpha = y$ and predicts the sign of $\\sum_i \\alpha_i K(x, x_i)$. It is simpler to make exact and, on these data, gives the same signs; the SVM matters for the margin argument in the proof, not for the accuracies here.' },
      { title: 'What the proof says, and what it does not', body: 'If an efficient classical learner could reach accuracy $1/2 + 1/\\mathrm{poly}(\\log p)$, it could be turned into an efficient discrete-log algorithm. The classical cost of a discrete log grows like $\\sqrt{p}$ for generic methods (baby-step giant-step). At $p = 2053$ that is about 91 steps, so a classical learner can simply tabulate the logs and use the same kernel. The separation appears only when $p$ has hundreds of digits, where the quantum computer would also need to be fault tolerant.' },
    ],

    keyConcepts: [
      'Discrete logarithm problem', 'Quantum feature maps and kernels', 'Inversion test and SWAP test',
      'Kernel ridge and SVM classifiers', 'Sample complexity', 'Provable versus measured advantage',
    ],

    literature: [
      {
        title: 'A rigorous and robust quantum speed-up in supervised machine learning',
        authors: 'Liu, Arunachalam, Temme', year: 2021, arxiv: '2010.02174',
        contribution: 'Built the discrete-log concept class and proved that an SVM on a fault-tolerantly estimated quantum kernel learns it, robust to additive sampling error, while no efficient classical learner beats random guessing by an inverse polynomial if discrete log is hard (Nature Physics 17, 1013).',
        why: 'The construction this studio builds, and the claims (few samples, robustness, classical hardness) its sweeps test.',
      },
      {
        title: 'Supervised learning with quantum-enhanced feature spaces',
        authors: 'Havlíček, Córcoles, Temme, Harrow, Kandala, Chow, Gambetta', year: 2019, arxiv: '1804.11326',
        contribution: 'Introduced quantum kernel estimation on hardware and the quantum kernel SVM (Nature 567, 209).',
        why: 'Where estimating a kernel entry from shots comes from.',
      },
      {
        title: 'Power of data in quantum machine learning',
        authors: 'Huang, Broughton, Mohseni, Babbush, Boixo, Neven, McClean', year: 2021, arxiv: '2011.01938',
        contribution: 'Showed that classical models trained on data can match many quantum models, so a learning advantage has to be assessed with the data included (Nature Communications 12, 2631).',
        why: 'Why the comparison here includes a classical learner that is given what the data allow.',
      },
      {
        title: 'The inductive bias of quantum kernels',
        authors: 'Kübler, Buchholz, Schölkopf', year: 2021, arxiv: '2106.03747',
        contribution: 'Argued that a quantum kernel helps only when its function class is low-dimensional, hard to compute classically and matched to the problem, and that generic quantum kernels can need exponentially many measurements (NeurIPS 2021).',
        why: 'The discrete-log kernel is a case that meets all three conditions by design; most do not.',
      },
      {
        title: 'Quantum machine learning in feature Hilbert spaces',
        authors: 'Schuld, Killoran', year: 2019, arxiv: '1803.07128',
        contribution: 'Framed quantum circuits as feature maps into a Hilbert space and the resulting kernels (Phys. Rev. Lett. 122, 040504).',
        why: 'The kernel view the studio is built on.',
      },
    ],

    experimentControls: [
      { name: 'Prime p', options: '127 · 257 · 521 · 1031 · 2053', effect: 'The group. The feature interval is d = (p − 1)/4 throughout, so the problem keeps its shape as p grows.' },
      { name: 'Training points', options: '4 to 128', effect: 'Drawn without replacement with a fresh concept shift every trial. The test set is the next 100 points, or whatever the group has left.' },
      { name: 'Shots per kernel entry', options: '4 · 16 · 64 · 256 · 1,024 · exact', effect: 'Each pair is estimated once from a binomial draw, so the Gram matrix stays symmetric.' },
      { name: 'Estimator', options: 'inversion test · SWAP test', effect: 'Variance F(1 − F)/R against (1 − F²)/R.' },
      { name: 'Trials', options: '20 (studio) · 10 or 30 per point (lab)', effect: 'Each trial is a new concept and sample; the error bars are the standard error over trials.' },
      { name: 'Sweep axis (lab)', options: 'training points · shots · p', effect: 'The other two stay at the values set.' },
      { name: 'Seed', options: 'any integer', effect: 'Fixes every concept, sample and shot draw.' },
    ],

    analysisNotes:
      'Every accuracy is the mean over trials, each a fresh hidden shift and a fresh sample, with its standard error; the studio also prints the range, since a single trial can land anywhere from the low 40s to the high 50s for a learner at chance. Three learners see the same split. "Classical with logs" uses the exact feature-map kernel, so with exact kernels it matches the quantum learner point for point, which is the right reading of the result: at these primes the quantum kernel buys nothing that a log table does not. What the studio can measure is size-independent behaviour: training points needed (a few dozen, flat in p at fixed d/p), and tolerance of shot noise (the inversion test works at a handful of shots; the SWAP test needs more). The model leaves out the circuits themselves (state preparation, the cost of $U(x)$), gate noise, and the margin analysis of the SVM.',

    publishedComparison: {
      rows: [
        { metric: 'Quantum learner succeeds', sim: '98.6% ± 0.3% test accuracy (p = 1031, 64 training points, 64 shots, inversion test, 20 trials)', published: 'Learns the concept with high accuracy from polynomially many samples (Liu et al.)' },
        { metric: 'Generic classical learner', sim: 'RBF on x: 47.6% ± 0.8% (single trials 43% to 56%)', published: 'No efficient classical learner beats chance by an inverse polynomial, if discrete log is hard' },
        { metric: 'Classical learner with logs', sim: '98.7% ± 0.3%, the same as the quantum kernel', published: 'Not in the paper; possible here because a table of 1,030 logs is cheap' },
        { metric: 'Samples needed', sim: '95% reached at 32 training points; flat from p = 127 to 2,053 (97.0%, 96.3%, 97.4%, 97.1%, 96.6% at 32 points)', published: 'Polynomial in log p (Liu et al.)' },
        { metric: 'Robust to shot noise', sim: 'Inversion test: 95.4% at 4 shots, 96.9% at 64, 97.1% exact; SWAP test: 80.4% at 4, 95.7% at 64 (32 training points)', published: 'Robust to additive kernel-estimation error (Liu et al.)' },
        { metric: 'Kernel formula', sim: 'Tent squared, equal to overlaps of explicit 257-dimensional states to 12 digits', published: '|⟨φ(x)|φ(x′)⟩|² for the coset state (Liu et al.)' },
      ],
      discussion:
        'Everything the theorem says that does not depend on the size of p reproduces: the quantum-kernel learner reaches 95% from a few dozen samples, needs no more at p = 2053 than at 127, and tolerates very few shots per entry with the inversion test the paper uses. A generic classical kernel stays at chance. The separation itself cannot be reproduced, and the studio shows why: a classical learner that tabulates discrete logs matches the quantum learner exactly, because at these primes that table is small. The advantage is a statement about cryptographic sizes, where it rests on the hardness of discrete log and requires a fault-tolerant quantum computer to evaluate the kernel. One detail of the old studio was wrong in the other direction: it described its estimator as a SWAP test but used the inversion-test variance; both are now available and labelled.',
    },

    openProblems: [
      'Advantage on data that is not built for it (as of 2026). The discrete-log separation rests on a cryptographic structure planted in the labels. Is there a natural dataset, such as data produced by a quantum process, where a quantum kernel provably or measurably beats every classical learner given the same data?',
      'Kernel concentration. For generic feature maps the kernel values concentrate around a constant as qubits are added, so exponentially many shots are needed (Kübler et al.). Which feature maps avoid this while remaining hard to simulate?',
      'Near-term versions. The construction needs a fault-tolerant computer to prepare the coset states. Is there a separation that survives on noisy hardware, where the kernel is estimated with gate errors as well as shot noise?',
      'Beyond kernels. Do variational or other quantum models give provable separations of the same strength, and how do their sample complexities compare?',
    ],

    references: [
      { cite: 'Liu, Arunachalam and Temme, A rigorous and robust quantum speed-up in supervised machine learning (2021)', arxiv: '2010.02174' },
      { cite: 'Havlíček et al., Supervised learning with quantum-enhanced feature spaces (2019)', arxiv: '1804.11326' },
      { cite: 'Huang et al., Power of data in quantum machine learning (2021)', arxiv: '2011.01938' },
      { cite: 'Kübler, Buchholz and Schölkopf, The inductive bias of quantum kernels (2021)', arxiv: '2106.03747' },
      { cite: 'Schuld and Killoran, Quantum machine learning in feature Hilbert spaces (2019)', arxiv: '1803.07128' },
      { cite: 'Biamonte et al., Quantum machine learning (2017)', arxiv: '1611.09347' },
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
      'A transmon is not a two-level system: a third level sits a few hundred megahertz below the qubit transition. A fast microwave pulse has a broad spectrum, so it also drives the qubit into that third level (leakage) and shifts the qubit frequency while it plays (a phase error). Making the pulse slower fixes both but gives decoherence more time. Motzoi, Gambetta, Rebentrost and Wilhelm (2009) showed that adding a second, quadrature drive proportional to the derivative of the first (DRAG) cancels the leakage to first order at no cost in time, and DRAG pulses are now standard on superconducting hardware. This studio simulates the gate on a three-level model, so leakage is real rather than assumed; it finds the best DRAG coefficient, maps the trade-off against gate time, and measures the result the way a lab does, with randomized benchmarking built from the simulated pulses, including the case where leakage makes that benchmark misleading.',

    researchQuestion:
      'For a transmon of given anharmonicity and coherence, which pulse shape and gate time give the lowest single-qubit error, how close is the best DRAG coefficient to the first-order value −1/2, and does randomized benchmarking report that error correctly when the pulse leaks?',

    background: [
      { title: 'The transmon as a qutrit', body: 'In the frame rotating at the qubit frequency, $H(t) = \\Delta |2\\rangle\\langle 2| + \\tfrac{I(t)}{2}(a + a^\\dagger) + \\tfrac{Q(t)}{2} i(a^\\dagger - a)$, where $\\Delta$ is the anharmonicity (about $-200$ to $-450$ MHz times $2\\pi$) and $I$, $Q$ are the two drive quadratures. The drive couples $0 \\leftrightarrow 1$ with strength 1 and $1 \\leftrightarrow 2$ with strength $\\sqrt{2}$, so any pulse that rotates the qubit also drives the leakage transition.' },
      { title: 'Why fast pulses fail', body: 'A pulse of length $t_g$ has spectral width of order $1/t_g$. Once that is comparable to $|\\Delta|$, the pulse puts population into $|2\\rangle$, and the virtual excursion through $|2\\rangle$ also shifts the qubit frequency during the pulse, which leaves a phase error. Both grow quickly as $t_g$ shrinks.' },
      { title: 'DRAG', body: 'Keep the Gaussian $I(t)$ and add $Q(t) = \\beta \\dot I(t)/\\Delta$. Motzoi et al. derived the first-order correction $Q = -\\lambda^2 \\dot I/(4\\Delta)$ with $\\lambda = \\sqrt{2}$ for a transmon, which in this convention is $\\beta = -1/2$. Higher-order effects move the best $\\beta$ for very short pulses, and a frequency (detuning) correction is needed for the phase error; calibrating the amplitude as well captures part of that here.' },
      { title: 'Measuring a gate error', body: 'The average gate fidelity of the computational block $M$ against the target $V$ is $F = (|\\mathrm{Tr}(V^\\dagger M)|^2 + \\mathrm{Tr}(M^\\dagger M))/6$, taken after the best virtual-Z frame changes (free on hardware). Leaked population reduces $\\mathrm{Tr}(M^\\dagger M)$. A lab cannot compute $F$ directly; it runs randomized benchmarking: random Clifford sequences of length $m$ plus an inverting Clifford, whose survival decays like $A p^m + B$, giving an error per Clifford of $(1 - p)/2$.' },
      { title: 'When benchmarking misleads', body: 'Standard RB assumes errors stay inside the qubit. Leaked population is neither 0 nor 1 when it is measured, so the survival settles below 1/2 and the fitted decay mixes leakage with ordinary error. Wood and Gambetta (2018) define leakage and seepage rates and modify RB to measure them separately.' },
      { title: 'Decoherence and the trade-off', body: 'For a gate of length $t$, energy relaxation and dephasing add a first-order infidelity $t/(6T_1) + t/(3T_2)$. Adding this to the simulated coherent error gives a U-shaped curve in $t_g$: leakage-limited when short, decoherence-limited when long. A better pulse moves the minimum to shorter gates.' },
    ],

    keyConcepts: [
      'Transmon as a qutrit', 'Leakage and AC Stark phase error', 'DRAG quadrature, beta = −1/2',
      'Leakage-aware average gate fidelity', 'Randomized benchmarking', 'Gate time against decoherence',
    ],

    literature: [
      {
        title: 'Simple pulses for elimination of leakage in weakly nonlinear qubits',
        authors: 'Motzoi, Gambetta, Rebentrost, Wilhelm', year: 2009, arxiv: '0901.0534',
        contribution: 'Introduced DRAG: a quadrature drive proportional to the derivative of the main one removes leakage to first order, reducing error by about an order of magnitude over the best smooth pulses (Phys. Rev. Lett. 103, 110501).',
        why: 'The pulse this studio simulates and the β = −1/2 it checks.',
      },
      {
        title: 'Analytic control methods for high-fidelity unitary operations in a weakly nonlinear oscillator',
        authors: 'Gambetta, Motzoi, Merkel, Wilhelm', year: 2011, arxiv: '1011.1949',
        contribution: 'Derived the family of DRAG solutions to higher order by an adiabatic expansion, including the detuning and phase corrections (Phys. Rev. A 83, 012308).',
        why: 'Why the best β moves away from −1/2 for fast pulses, and why a phase correction remains.',
      },
      {
        title: 'Reduced phase error through optimized control of a superconducting qubit',
        authors: 'Lucero et al.', year: 2010, arxiv: '1007.1690',
        contribution: 'Measured and reduced the phase error of fast pulses by a factor of five, to about 1.6 degrees per gate, with leakage near 1e-4 for 20% faster gates (Phys. Rev. A 82, 042339).',
        why: 'The phase error the studio shows next to leakage.',
      },
      {
        title: 'Measuring and suppressing quantum state leakage in a superconducting qubit',
        authors: 'Chen et al.', year: 2016, arxiv: '1509.05470',
        contribution: 'Measured leakage with a modified RB and, with DRAG and detuning, reached gate errors below 1e-3 and leakage near 1e-5 per gate (Phys. Rev. Lett. 116, 020501).',
        why: 'The experimental scale the simulated numbers are compared with.',
      },
      {
        title: 'Robust randomized benchmarking of quantum processes',
        authors: 'Magesan, Gambetta, Emerson', year: 2011, arxiv: '1009.3639',
        contribution: 'Showed that the RB decay gives a reliable estimate of the average error over a gate set, under stated conditions (Phys. Rev. Lett. 106, 180504).',
        why: 'The benchmark the lab runs on simulated pulses, and its assumptions.',
      },
      {
        title: 'Quantification and characterization of leakage errors',
        authors: 'Wood, Gambetta', year: 2018, arxiv: '1704.03081',
        contribution: 'Defined leakage and seepage rates and a modified RB that measures them alongside the average gate fidelity (Phys. Rev. A 97, 032306).',
        why: 'Why RB on a leaky pulse settles below 1/2 and what to measure instead.',
      },
    ],

    experimentControls: [
      { name: 'Anharmonicity Δ/2π', options: '−200 · −270 · −330 · −450 MHz', effect: 'How far the third level is from the qubit transition.' },
      { name: 'Gate time', options: '4 to 60 ns (studio), 4 to 40 ns X90 (benchmark)', effect: 'Gaussian width σ = t_g/4, area set to the target angle.' },
      { name: 'DRAG coefficient β', options: '−1.5 to 1', effect: 'Q = βİ/Δ. The studio sweeps 26 values and interpolates the best one.' },
      { name: 'Target', options: 'X (π) · X (π/2)', effect: 'The gate the fidelity is measured against, after the best virtual-Z frames.' },
      { name: 'Pulse (benchmark)', options: 'Gaussian · DRAG β = −1/2 · calibrated DRAG', effect: 'Calibrated tunes amplitude and β numerically for this gate (Nelder-Mead), as a calibration loop would.' },
      { name: 'T1', options: '20 · 60 · 200 µs, T2 = 1.3 T1', effect: 'First-order decoherence t/(6T1) + t/(3T2), added to the trade-off and applied in RB as a Pauli channel.' },
      { name: 'RB sequences', options: '10 or 30 per length, m = 1 to 2,048', effect: 'Each sequence runs on the qutrit density matrix; the error bar is a bootstrap over sequences.' },
      { name: 'Seed', options: 'any integer', effect: 'Fixes the Clifford sequences.' },
    ],

    analysisNotes:
      'The pulse studio has no randomness: every number is a deterministic simulation (RK4 with a step of at most 0.05 in units of the fastest frequency, checked against a scipy time-sliced exponential to four digits). Gate error and leakage are shown on a log scale against β, and the best β is a parabola through the three lowest points. The trade-off adds simulated coherent error to first-order decoherence; adding them assumes both are small. The benchmark fits $A p^m + B$ with $0 \\le B \\le 1$ by least squares; the error per Clifford is $(1 - p)/2$ and its error bar comes from resampling sequences. The prediction it is compared with is two X90 errors plus the Pauli channel. Agreement means the benchmark works; a gap together with $B$ well below 1/2 means leakage is distorting it. Not modelled: a real T1 process inside the pulse, the detuning correction, readout, crosstalk, and drive distortion.',

    publishedComparison: {
      rows: [
        { metric: 'Best DRAG coefficient', sim: '−0.497 at 20 ns, −0.481 at 8 ns, −0.528 at 6 ns, −0.604 at 4 ns (−270 MHz)', published: 'First order: −λ²/4 = −1/2 with λ = √2 (Motzoi et al.)' },
        { metric: 'Error reduction from DRAG', sim: '20 ns π pulse: 3.7e-3 (Gaussian) to 1.4e-5 (β = −1/2), 266 times', published: 'About an order of magnitude over the best smooth pulses (Motzoi et al.); the Gaussian here is not optimised, so the ratio is larger' },
        { metric: 'Best gate time, T1 = 60 µs', sim: 'Calibrated DRAG 12 ns, total 1.2e-4; DRAG β = −1/2 15 ns, 1.5e-4; plain Gaussian still improving at 75 ns, 7.9e-4', published: 'DRAG enables gates of a few tens of ns limited by decoherence (Chow et al., Phys. Rev. A 82, 040305, 2010)' },
        { metric: 'Gate error and leakage', sim: '20 ns calibrated DRAG: error 5.2e-6, leakage 5.2e-6 coherent; 2.8e-4 per Clifford with decoherence', published: 'Errors below 1e-3, leakage near 1e-5 per gate (Chen et al. 2016)' },
        { metric: 'RB reports the gate error', sim: 'DRAG at 20 ns: fitted 2.81e-4 ± 0.01e-4 per Clifford against 2.84e-4 predicted, B = 0.495', published: 'RB estimates the average error (Magesan et al.)' },
        { metric: 'RB on a leaky pulse', sim: 'Gaussian at 8 ns: fitted 5.0e-4 ± 1.0e-4 against 8.3e-4 predicted; survival settles at B = 0.25', published: 'Leakage breaks the standard RB model; measure it separately (Wood and Gambetta)' },
        { metric: 'Propagator check', sim: '20 ns π pulse: error 3.718e-3, leakage 1.953e-5 (β = 0); 1.397e-5, 5.13e-6 (β = −1/2)', published: 'scipy time-sliced expm, same Hamiltonian: identical to four digits' },
      ],
      discussion:
        'The first-order DRAG coefficient holds for gates of 8 ns and longer on a −270 MHz transmon and drifts for shorter ones, as the higher-order theory predicts. The remaining error of a slow Gaussian is mostly phase error from the Stark shift, not leakage; DRAG and a small amplitude correction remove most of both. With T1 = 60 µs the best gate is 12 to 15 ns and decoherence dominates beyond about 12 ns, which is why labs moved to shorter gates once DRAG removed leakage. Benchmarking the simulated pulses reproduces the predicted error when leakage is negligible. When the pulse leaks, the survival settles below 1/2 and the standard fit no longer measures the gate error, the reason leakage RB exists. Two references often cited for this topic are not on arXiv and so are cited in the text: Chow et al. 2010 (DRAG with RB, error per gate 0.007 ± 0.005 with 4 ns pulses) and Khaneja et al. 2005 (GRAPE). The old studio called its two-parameter search GRAPE; it is a calibration, and is now named as one.',
    },

    openProblems: [
      'Leakage in error-corrected memories (as of 2026). Leaked qubits spread errors through syndrome circuits. How much leakage per gate can a surface or qLDPC memory tolerate with leakage-reduction units, and how should decoders use leakage flags?',
      'Fast gates beyond DRAG. For gates of a few nanoseconds, which closed-loop or model-based optimal control (including GRAPE on a calibrated model) gives the best error, and how robust is it to drift?',
      'Two-qubit gates. Leakage and phase errors are larger in fast two-qubit gates. Do DRAG-like corrections for two-qubit interactions reach the same suppression?',
      'Benchmarking honestly. Which combination of RB variants (leakage RB, interleaved RB, cycle benchmarking) gives a single-qubit error budget that predicts error-corrected performance?',
    ],

    references: [
      { cite: 'Motzoi, Gambetta, Rebentrost and Wilhelm, Simple pulses for elimination of leakage in weakly nonlinear qubits (2009)', arxiv: '0901.0534' },
      { cite: 'Gambetta, Motzoi, Merkel and Wilhelm, Analytic control methods for high-fidelity unitary operations in a weakly nonlinear oscillator (2011)', arxiv: '1011.1949' },
      { cite: 'Lucero et al., Reduced phase error through optimized control of a superconducting qubit (2010)', arxiv: '1007.1690' },
      { cite: 'Chen et al., Measuring and suppressing quantum state leakage in a superconducting qubit (2016)', arxiv: '1509.05470' },
      { cite: 'Magesan, Gambetta and Emerson, Robust randomized benchmarking of quantum processes (2011)', arxiv: '1009.3639' },
      { cite: 'Wood and Gambetta, Quantification and characterization of leakage errors (2018)', arxiv: '1704.03081' },
    ],
  },
}

export function getResearchWorkspace(slug) {
  return WORKSPACES[slug] || null
}

export function isResearchWorkspace(slug) {
  return Boolean(WORKSPACES[slug])
}
