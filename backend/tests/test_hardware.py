"""What a hardware run may be, and who pays for it."""

from datetime import datetime, timezone

import pytest

from app.services.hardware import (
    FREE_PER_DAY, MAX_DEPTH, MAX_QUBITS, check_qasm, normalise_counts, runs_today,
)

BELL = """OPENQASM 2.0;
include "qelib1.inc";
qreg q[2];
creg c[2];
h q[0];
cx q[0],q[1];
measure q[0] -> c[0];
measure q[1] -> c[1];
"""


def test_a_measured_bell_pair_passes_unchanged():
    qasm, n, depth = check_qasm(BELL)
    assert n == 2 and depth == 3 and qasm == BELL


def test_a_circuit_without_measurement_gets_one():
    qasm, n, _ = check_qasm(BELL.split("measure")[0])
    assert n == 2 and qasm.count("measure") == 2


def test_limits_are_refused_with_a_sentence():
    with pytest.raises(ValueError, match="empty"):
        check_qasm("   ")
    big = "OPENQASM 2.0;\ninclude \"qelib1.inc\";\nqreg q[%d];\nh q[0];\n" % (MAX_QUBITS + 1)
    with pytest.raises(ValueError, match=f"1 to {MAX_QUBITS}"):
        check_qasm(big)
    deep = "OPENQASM 2.0;\ninclude \"qelib1.inc\";\nqreg q[1];\n" + "h q[0];\n" * (MAX_DEPTH + 1)
    with pytest.raises(ValueError, match="deep"):
        check_qasm(deep)
    with pytest.raises(ValueError, match="condition"):
        check_qasm(BELL + "if(c==1) x q[0];\n")
    with pytest.raises(ValueError, match="could not be read"):
        check_qasm("OPENQASM 2.0; qreg q[1]; frobnicate q[0];")


def test_runs_today_counts_this_utc_day_only():
    now = datetime(2026, 9, 21, 1, tzinfo=timezone.utc)
    rows = [{"created_at": "2026-09-21T00:30:00+00:00"}, {"created_at": "2026-09-20T23:59:00+00:00"},
            {"created_at": "2026-09-21T06:00:00+05:30"}]  # 00:30 UTC
    assert runs_today(rows, now) == 2
    assert FREE_PER_DAY == 1


def test_counts_are_fixed_width_binary_labels():
    assert normalise_counts({"0x3": 5, "01": 2, "1 1": 1}, 2) == {"11": 6, "01": 2}
    assert normalise_counts({"1": 4}, 3) == {"001": 4}
