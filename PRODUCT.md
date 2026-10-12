# Product direction and current scope

<!-- impeccable:product-schema 1 -->

## Product

**Quantum Codebook** is a web platform for learning quantum computing through explanations, mathematics, interactive experiments, coding, and guided projects. The company brand is **Qaulium AI**.

## Current implementation

The checked-in curriculum roster has 31 lessons across five tracks: beginner, intermediate, hardware, advanced, and research. Current product areas include lesson labs, the circuit sandbox, a Python compiler, research notebook, guided project workspaces, assessment, contests, review, certificates, a tutor, account progress, and admin tools. See `frontend/src/lib/lessons.js`, `frontend/src/pages/`, and `backend/app/routes/` for the implementation roster.

The product uses React/Vite, FastAPI, Supabase Auth/Postgres, and multiple classical simulation engines. IBM hardware execution and model-backed tutor replies depend on external credentials and service availability. Their implementation is not evidence that those integrations are active in a particular environment.

## Product stage and evidence

The repository represents a **feature-rich MVP / early beta**. It includes CI, tests, database migrations, and deployment workflows. No checked-in user research, active-user counts, testimonials, learning-outcome measurements, retention data, or service-level objectives substantiate product impact or production scale. Do not present those outcomes as established facts.

## Direction

The intended learner experience is to:

1. Build durable understanding through retrieval and practice.
2. Build quantum programs and investigate results with real software frameworks.
3. Follow a coherent course path and complete applied projects.
4. Understand what classical simulation and available quantum hardware can and cannot demonstrate.

These are product goals, not measured outcomes. Certificates and course completion record activity under the current rules; they do not establish independent mastery.

## Product principles

1. **Retrieval over passive reading.** Give learners chances to recall and apply ideas.
2. **Interact, then explain.** Pair concepts with experiments where practical.
3. **Beginner-first, not beginner-only.** Make an entry point clear while supporting deeper study.
4. **One source per fact.** Derive curriculum and progress displays from canonical data where possible.
5. **Be clear about the machine.** Label simulation, noise assumptions, snapshots, and hardware runs accurately.

## Accessibility and context

The intended primary use is a focused laptop session; mobile should support reading and review. The project states WCAG 2.2 AA as its working target, including keyboard access, visible focus, text alternatives, meaning beyond color, and reduced-motion support. Treat this as a target, not a completed independent audit.

## Constraints to account for

- Browser statevector simulation is limited to small circuits; the sandbox allows up to 12 qubits.
- Backend execution and rate limits are process-local; horizontal scaling requires shared coordination.
- Real hardware and AI features depend on external provider configuration and quotas.
- No analytics or learner-outcome evidence is currently recorded in this specification.

## Source of truth

Current implementation details belong in the code roster and subsystem docs, not in aspirational product statements. Start with the root `README.md`; see `PLATFORM_OVERVIEW.md` for the current feature summary.
