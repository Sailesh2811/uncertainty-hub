# Quantum Codebook: current platform overview

Quantum Codebook is a web learning platform for quantum computing, from introductory qubits and gates through algorithms, hardware platforms, and selected research topics. It combines instructional material with interactive browser labs and standalone tools.

**Current stage:** feature-rich MVP / early beta. The source includes frontend, backend, database migrations, and CI. Source code alone does not confirm that every integration is configured or that a deployment is operating reliably.

## Curriculum

The current roster is maintained in `frontend/src/lib/lessons.js` and contains 31 lessons in five tracks:

1. **Beginner (5):** qubits and states, single gates, superposition, measurement, entanglement.
2. **Intermediate (10):** multi-qubit systems, protocols, quantum algorithms, VQE, noise, and error correction.
3. **Hardware (5):** qubit modalities, superconducting chips, trapped ions and atoms, diamond and spin qubits, cryogenics and control.
4. **Advanced (5):** Shor's algorithm, Hamiltonian simulation, QAOA, quantum walks, surface codes.
5. **Research (6):** variational algorithms, machine learning, topological computing, chemistry, fault tolerance, and networking.

Lesson material lives in `backend/content/`. Most lessons are generated from JSON content; selected lessons use hand-built paginated chapters and custom interactive figures. Lessons include labs and assessments where appropriate. Standard lessons complete through a passing quiz; research lessons use a reading-completion path.

## Tools and learning features

- **Circuit Sandbox:** compose and simulate small circuits in the browser, inspect state and measurement views, import OpenQASM 2, and export code.
- **Compiler:** run supported quantum Python frameworks on backend workers. Sign-in and server configuration are required.
- **Research Notebook:** create notes with math, code, circuits, attachments, versions, and sharing; local-first behavior and signed-in cloud sync are supported.
- **Projects and research studios:** guided workspaces with labs and code exercises, listed in the project registry.
- **Learning account features:** progress, quiz history, dashboard, review, assessment, contests, certificates, and saved work.
- **Tutor and hardware paths:** implemented integrations that depend on configured external providers. Their presence in source does not guarantee they are enabled in each deployment.

## System outline

- React and Vite single-page frontend in `frontend/`.
- FastAPI backend and Python quantum libraries in `backend/`.
- Supabase Auth and Postgres with migrations and RLS in `supabase/`.
- CI checks frontend lint/build and backend import/tests.
- Deployment workflows are present for Azure frontend/backend; a Vercel rewrite file targets a Railway API. Confirm the intended environment before deployment.

## Limits to keep visible

- Browser statevector circuits are small-scale. The sandbox limit is 12 qubits, and simulation cost grows exponentially with qubit count.
- Server simulation is classical simulation, not a quantum processor. Supported circuit features depend on the selected engine.
- Compiler execution is bounded by worker pool and resource controls. POSIX resource limits are not equivalent on Windows development hosts.
- Rate limiting is process-local, and the backend container runs one Uvicorn worker. Horizontal scaling requires shared limits and capacity planning.
- IBM hardware runs, tutor responses, authentication, and cloud persistence require valid external configuration. Hardware jobs also have strict size and quota limits.
- The project has no checked-in evidence of learner outcomes, active user numbers, uptime, or production load capacity.

## Source of truth

The lesson roster is `frontend/src/lib/lessons.js`; backend lessons are in `backend/content/`; route registration is in `backend/app/main.py`; database history is in `supabase/migrations/`. See the root `README.md` for setup and links to subsystem documentation. `PROJECT_REPORT.md` is a historical snapshot and is not the current architecture reference.
