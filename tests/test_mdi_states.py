"""Run the JS-side tests of MDI sub-window states under node.

Covers minimizing, maximizing, restoring and resizing sub-windows (see
tests/mdi_states.mjs).

Skipped when node isn't installed.
"""

import shutil
import subprocess
from pathlib import Path

import pytest

SCRIPT = Path(__file__).parent / "mdi_states.mjs"


@pytest.mark.skipif(shutil.which("node") is None,
                    reason="node is not installed")
def test_mdi_states():
    proc = subprocess.run(["node", str(SCRIPT)], capture_output=True,
                          text=True)
    assert proc.returncode == 0, (
        f"JS MDI state tests failed:\n{proc.stdout}\n{proc.stderr}")
    assert "all passed" in proc.stdout
