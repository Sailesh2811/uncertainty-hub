"""The two SDK touch points, against a fake qiskit_ibm_runtime.

The real SDK is not exercised here (no token in CI). What is pinned is the
contract our code relies on: which calls are made, that the device name and
shot count reach the sampler, and how IBM's job states fold into the table's.
"""

import sys
import types
from unittest.mock import MagicMock

import pytest

from app.services import hardware as hw

BELL = 'OPENQASM 2.0;\ninclude "qelib1.inc";\nqreg q[2];\ncreg c[2];\nh q[0];\ncx q[0],q[1];\nmeasure q[0] -> c[0];\nmeasure q[1] -> c[1];\n'


@pytest.fixture
def fake_runtime(monkeypatch):
    monkeypatch.setenv("IBM_QUANTUM_TOKEN", "t")
    monkeypatch.setenv("IBM_SERVICE_CRN", "crn")
    mod = types.ModuleType("qiskit_ibm_runtime")
    service = MagicMock(name="service")
    backend = MagicMock(name="backend")
    backend.target = None
    service.backend.return_value = backend
    mod.QiskitRuntimeService = MagicMock(return_value=service)
    sampler = MagicMock(name="sampler")
    sampler.run.return_value.job_id.return_value = "ibm-77"
    mod.SamplerV2 = MagicMock(return_value=sampler)
    monkeypatch.setitem(sys.modules, "qiskit_ibm_runtime", mod)
    return mod, service, sampler


def test_submit_names_the_device_and_the_shots(fake_runtime, monkeypatch):
    mod, service, sampler = fake_runtime
    # transpiling needs a real target; stand the pass manager in with identity
    monkeypatch.setattr("qiskit.transpiler.preset_passmanagers.generate_preset_pass_manager",
                        lambda **kw: MagicMock(run=lambda qc: qc))
    assert hw.submit(BELL, "ibm_brisbane", 1024) == "ibm-77"
    mod.QiskitRuntimeService.assert_called_once_with(channel="ibm_quantum_platform", token="t", instance="crn")
    service.backend.assert_called_once_with("ibm_brisbane")
    circuits, kwargs = sampler.run.call_args.args[0], sampler.run.call_args.kwargs
    assert len(circuits) == 1 and circuits[0].num_qubits == 2 and kwargs == {"shots": 1024}


def _job(state, counts=None, error=None):
    job = MagicMock()
    job.status.return_value = state
    if counts is not None:
        reg = MagicMock(); reg.get_counts.return_value = counts
        data = types.SimpleNamespace(c=reg)
        job.result.return_value = [types.SimpleNamespace(data=data)]
    job.error_message.return_value = error
    return job


def test_refresh_folds_ibm_states_into_the_table_vocabulary(fake_runtime):
    mod, service, _ = fake_runtime
    service.job.return_value = _job("QUEUED")
    assert hw.refresh("x", 2) == ("queued", None, None)
    service.job.return_value = _job("RUNNING")
    assert hw.refresh("x", 2) == ("running", None, None)
    service.job.return_value = _job("DONE", counts={"0x0": 3, "11": 5})
    assert hw.refresh("x", 2) == ("done", {"00": 3, "11": 5}, None)
    service.job.return_value = _job("ERROR", error="calibration in progress")
    assert hw.refresh("x", 2) == ("failed", None, "calibration in progress")
    service.job.return_value = _job("CANCELLED")
    assert hw.refresh("x", 2)[0] == "failed"


def test_refresh_falls_back_to_the_first_register(fake_runtime):
    _, service, _ = fake_runtime
    reg = MagicMock(); reg.get_counts.return_value = {"01": 7}
    job = MagicMock(); job.status.return_value = "DONE"
    job.result.return_value = [types.SimpleNamespace(data=types.SimpleNamespace(meas=reg))]
    service.job.return_value = job
    assert hw.refresh("x", 2) == ("done", {"01": 7}, None)
