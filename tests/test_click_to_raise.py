"""Run the JS-side click-to-raise tests under node.

Covers raising MDI sub-windows, TopLevels and Dialogs by a press inside
them (see tests/click_to_raise.mjs).

Skipped when node isn't installed.
"""

import shutil
import subprocess
from pathlib import Path

import pytest

SCRIPT = Path(__file__).parent / "click_to_raise.mjs"


@pytest.mark.skipif(shutil.which("node") is None,
                    reason="node is not installed")
def test_click_to_raise():
    proc = subprocess.run(["node", str(SCRIPT)], capture_output=True,
                          text=True)
    assert proc.returncode == 0, (
        f"JS click-to-raise tests failed:\n{proc.stdout}\n{proc.stderr}")
    assert "all passed" in proc.stdout
