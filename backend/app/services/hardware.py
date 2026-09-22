"""
Real hardware runs: the rules, and the one place the IBM SDK is touched.

Pure parts (testable without IBM):
  check_qasm(qasm)            parse and bound a circuit, add measurements if
                              it has none, refuse what the free tier should
                              not pay for
  runs_today(rows, now)       how many of the user's jobs started this UTC day
  normalise_counts(counts, n) a Qiskit counts map as the frontend labels it

IBM parts (lazy imports, so tests and a server with no token never load the
SDK): submit() hands a circuit to SamplerV2 on the named backend and returns
IBM's job id; refresh() reads a job's status and, when done, its counts.

Limits are deliberately small. IBM's open plan is minutes a month for the
whole site, so a run is one to five qubits, shallow, 1024 shots, and the
API caps how many runs the site starts in a month.
"""

import logging
import os
from datetime import datetime, timezone
from typing import Dict, Iterable, Optional, Tuple

logger = logging.getLogger(__name__)

MAX_QUBITS = 5
MAX_DEPTH = 40
SHOTS = 1024
FREE_PER_DAY = 1
EXTRA_RUN_PERK = "hardware-run"
MONTHLY_CAP = int(os.environ.get("HARDWARE_MONTHLY_CAP", "150"))

# Statuses IBM reports, folded to the four the table knows.
_FINAL_OK = {"DONE"}
_FINAL_BAD = {"ERROR", "CANCELLED", "CANCELED"}
_RUNNING = {"RUNNING"}


def enabled() -> bool:
    return bool(os.getenv("IBM_QUANTUM_TOKEN") and os.getenv("IBM_SERVICE_CRN"))


def check_qasm(qasm: str) -> Tuple[str, int, int]:
    """(qasm to run, num_qubits, depth), or raise ValueError with a plain sentence."""
    if not isinstance(qasm, str) or not qasm.strip():
        raise ValueError("The circuit is empty.")
    if len(qasm) > 20000:
        raise ValueError("The circuit is too long to send.")
    if "if(" in qasm.replace(" ", ""):
        raise ValueError("Classically conditioned gates cannot run on the hardware plan. Remove the condition and try again.")
    try:
        from qiskit import QuantumCircuit
        qc = QuantumCircuit.from_qasm_str(qasm)
    except Exception as exc:  # noqa: BLE001 - the parser's message names the line
        raise ValueError(f"The circuit could not be read as OpenQASM 2: {str(exc)[:160]}") from exc
    if qc.num_qubits < 1 or qc.num_qubits > MAX_QUBITS:
        raise ValueError(f"A hardware run takes 1 to {MAX_QUBITS} qubits. This circuit has {qc.num_qubits}.")
    if qc.depth() > MAX_DEPTH:
        raise ValueError(f"A hardware run is at most {MAX_DEPTH} layers deep. This circuit has {qc.depth()}.")
    if not any(inst.operation.name == "measure" for inst in qc.data):
        qc.measure_all(add_bits=False) if qc.num_clbits >= qc.num_qubits else qc.measure_all()
        from qiskit.qasm2 import dumps
        qasm = dumps(qc)
    return qasm, qc.num_qubits, qc.depth()


def runs_today(rows: Iterable[dict], now: Optional[datetime] = None) -> int:
    now = now or datetime.now(timezone.utc)
    today = now.date()
    return sum(1 for r in rows if datetime.fromisoformat(r["created_at"]).astimezone(timezone.utc).date() == today)


def normalise_counts(counts: Dict[str, int], num_qubits: int) -> Dict[str, int]:
    """Qiskit keys can carry spaces between registers and hex from some paths;
    the frontend wants a fixed-width binary label per outcome."""
    out: Dict[str, int] = {}
    for key, n in counts.items():
        label = str(key).replace(" ", "")
        if label.startswith("0x"):
            label = format(int(label, 16), f"0{num_qubits}b")
        label = label[-num_qubits:].rjust(num_qubits, "0")
        out[label] = out.get(label, 0) + int(n)
    return out


# ── IBM ────────────────────────────────────────────────────────────────────

def _service():
    from qiskit_ibm_runtime import QiskitRuntimeService
    return QiskitRuntimeService(
        channel="ibm_quantum_platform",
        token=os.getenv("IBM_QUANTUM_TOKEN"),
        instance=os.getenv("IBM_SERVICE_CRN"),
    )


def submit(qasm: str, device: str, shots: int = SHOTS) -> str:
    """Transpile for the device and queue one Sampler job. Returns IBM's job id."""
    from qiskit import QuantumCircuit
    from qiskit.transpiler.preset_passmanagers import generate_preset_pass_manager
    from qiskit_ibm_runtime import SamplerV2

    service = _service()
    backend = service.backend(device)
    qc = QuantumCircuit.from_qasm_str(qasm)
    isa = generate_preset_pass_manager(optimization_level=1, backend=backend).run(qc)
    sampler = SamplerV2(mode=backend)
    job = sampler.run([isa], shots=shots)
    return job.job_id()


def refresh(ibm_job_id: str, num_qubits: int) -> Tuple[str, Optional[Dict[str, int]], Optional[str]]:
    """(status, counts, error) for one job, in the table's vocabulary."""
    job = _service().job(ibm_job_id)
    state = str(job.status()).split(".")[-1].upper()
    if state in _FINAL_OK:
        result = job.result()
        pub = result[0]
        # SamplerV2 exposes one BitArray per classical register; ours is `c`
        # when the circuit named it, otherwise the first register.
        data = pub.data
        reg = getattr(data, "c", None) or getattr(data, "meas", None) or next(iter(vars(data).values()))
        return "done", normalise_counts(reg.get_counts(), num_qubits), None
    if state in _FINAL_BAD:
        msg = None
        try:
            msg = str(job.error_message())[:500]
        except Exception:  # noqa: BLE001
            pass
        return "failed", None, msg or "IBM reported the job failed."
    return ("running" if state in _RUNNING else "queued"), None, None
