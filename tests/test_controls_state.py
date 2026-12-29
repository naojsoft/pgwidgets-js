"""Run the JS-side tests of the state of controls and boxes
under node.

Covers groups of radio buttons, limits, items of a combo box and cells of a
grid (see tests/controls_state.mjs).

Skipped when node isn't installed.
"""

import shutil
import subprocess
from pathlib import Path

import pytest

SCRIPT = Path(__file__).parent / "controls_state.mjs"


@pytest.mark.skipif(shutil.which("node") is None,
                    reason="node is not installed")
def test_controls_state():
    proc = subprocess.run(["node", str(SCRIPT)], capture_output=True,
                          text=True)
    assert proc.returncode == 0, (
        f"JS controls tests failed:\n{proc.stdout}\n{proc.stderr}")
    assert "all passed" in proc.stdout
