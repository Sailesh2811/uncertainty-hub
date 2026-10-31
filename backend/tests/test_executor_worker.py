"""The worker's run of a program, called in-process (no pool, no IPC).

These pin what a learner sees: which line an error names, what a bare last
expression prints, and the structured channels the Compiler draws from.
"""

import os

import pytest

from app.services import executor_worker as worker


@pytest.fixture
def plot_dir(tmp_path):
    return str(tmp_path)


def run(code, plot_dir):
    return worker.execute_code(code, plot_dir)


def test_traceback_starts_at_the_learners_frame(plot_dir):
    result = run("x = 1\ny = 2\nraise ValueError('boom')\n", plot_dir)
    assert result["success"] is False
    assert "executor_worker.py" not in result["stderr"]
    assert 'File "<string>", line 3' in result["stderr"]
    assert "ValueError: boom" in result["stderr"]


def test_syntax_error_names_the_line(plot_dir):
    result = run("x = 1\nif x\n    pass\n", plot_dir)
    assert result["success"] is False
    assert "SyntaxError" in result["stderr"]
    assert "line 2" in result["stderr"]


def test_bare_last_expression_is_shown(plot_dir):
    result = run("a = 6\na * 7\n", plot_dir)
    assert result["success"] is True
    assert result["stdout"].strip() == "42"


def test_last_expression_none_prints_nothing(plot_dir):
    result = run("print('hi')\n", plot_dir)
    assert result["stdout"] == "hi\n"


def test_show_counts_returns_structured_counts(plot_dir):
    result = run("show_counts({'00': 510, '11': 514}, title='Bell')\n", plot_dir)
    assert result["success"] is True
    assert result["counts"] == [{"title": "Bell", "counts": {"00": 510, "11": 514}}]


def test_show_counts_rejects_a_non_mapping(plot_dir):
    result = run("show_counts(5)\n", plot_dir)
    assert result["success"] is False
    assert "show_counts() takes a dict" in result["stderr"]


def test_input_explains_itself(plot_dir):
    result = run("n = input('n? ')\n", plot_dir)
    assert result["success"] is False
    assert "input() is not available" in result["stderr"]


def test_time_is_importable(plot_dir):
    result = run("import time\nprint(time.perf_counter() > 0)\n", plot_dir)
    assert result["success"] is True
    assert result["stdout"].strip() == "True"


def test_blocked_import_says_why(plot_dir):
    result = run("import os\n", plot_dir)
    assert result["success"] is False
    assert "files, processes or the network" in result["stderr"]


def test_output_is_mirrored_for_a_killed_run(plot_dir):
    run("for i in range(3):\n    print(i)\n", plot_dir)
    with open(os.path.join(plot_dir, worker.PARTIAL_STDOUT_NAME), encoding="utf-8") as f:
        assert f.read() == "0\n1\n2\n"


@pytest.mark.skipif(worker.QuantumCircuit is None, reason="qiskit not installed")
def test_last_circuit_is_handed_off_as_qasm(plot_dir):
    code = "qc = QuantumCircuit(2)\nqc.h(0)\nqc.cx(0, 1)\n"
    result = run(code, plot_dir)
    assert result["success"] is True
    assert "OPENQASM 2.0" in result["circuit_qasm"]
    assert "cx q[0],q[1];" in result["circuit_qasm"]


def test_no_circuit_no_hand_off(plot_dir):
    assert run("x = 1\n", plot_dir)["circuit_qasm"] is None


def test_a_figure_returned_last_is_captured_not_printed(plot_dir):
    code = (
        "from matplotlib.figure import Figure\n"
        "fig = Figure()\n"
        "fig.add_subplot().plot([0, 1], [1, 0])\n"
        "fig\n"
    )
    result = run(code, plot_dir)
    assert result["success"] is True
    assert result["stdout"] == ""
    assert len(result["images"]) == 1


def test_import_guard_frame_is_not_shown(plot_dir):
    result = run("import numpy\nimport definitely_not_a_module_xyz\n", plot_dir)
    assert result["success"] is False
    assert "executor_worker.py" not in result["stderr"]
    assert 'File "<string>", line 2' in result["stderr"]


def test_qutip_runs_an_open_system(plot_dir):
    # QTM 05 teaches QuTiP; a damped qubit relaxes towards |0>, so <Z> rises to 1.
    code = (
        "import qutip as qt" + chr(10)
        + "import numpy as np" + chr(10)
        + "t = np.linspace(0, 20, 3)" + chr(10)
        + "r = qt.mesolve(0 * qt.sigmaz(), qt.basis(2, 1), t, [qt.destroy(2)], e_ops=[qt.sigmaz()])" + chr(10)
        + "print(round(float(r.expect[0][-1]), 3))" + chr(10)
    )
    result = run(code, plot_dir)
    assert result["success"] is True, result["stderr"]
    assert result["stdout"].strip() == "1.0"
