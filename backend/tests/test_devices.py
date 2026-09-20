"""Hardware Weather: the calibration route serves the snapshot when no IBM
credentials are set, and normalises IBM's property shape into ours."""
from app.routes import devices


def test_snapshot_served_without_credentials(monkeypatch):
    monkeypatch.delenv("IBM_QUANTUM_TOKEN", raising=False)
    monkeypatch.delenv("IBM_SERVICE_CRN", raising=False)
    devices._cache.update(at=0.0, payload=None)
    payload = devices.list_devices()
    assert payload["source"] == "snapshot"
    assert payload["devices"], "snapshot ships at least one device"
    dev = payload["devices"][0]
    assert dev["qubits"] == len(dev["qubit_props"])
    assert {"t1_us", "t2_us", "readout_error", "sx_error"} <= set(dev["qubit_props"][0])
    assert all(len(c["pair"]) == 2 for c in dev["couplers"])


def test_normalise_reads_ibm_property_lists():
    props = {
        "last_update_date": "2026-09-19T01:02:03Z",
        "qubits": [
            [{"name": "T1", "value": 180.2}, {"name": "T2", "value": 90.5},
             {"name": "readout_error", "value": 0.012}, {"name": "frequency", "value": 4.9}],
            [{"name": "T1", "value": 150.0}, {"name": "T2", "value": 70.0},
             {"name": "readout_error", "value": 0.02}, {"name": "frequency", "value": 5.0}],
        ],
        "gates": [
            {"gate": "sx", "qubits": [0], "parameters": [{"name": "gate_error", "value": 0.0004}]},
            {"gate": "ecr", "qubits": [0, 1], "parameters": [{"name": "gate_error", "value": 0.009}]},
        ],
    }
    out = devices._normalise("ibm_test", {"processor_type": {"family": "Eagle"}, "status": {"name": "online"}}, props)
    assert out["qubits"] == 2
    assert out["qubit_props"][0]["t1_us"] == 180.2
    assert out["qubit_props"][0]["sx_error"] == 0.0004
    assert out["couplers"] == [{"pair": [0, 1], "gate": "ecr", "error": 0.009}]
    assert out["calibration_at"] == "2026-09-19T01:02:03Z"
