"""Run the JS-side tests of scrolling a toolbar under node.

Covers the buttons and the mouse wheel, that scroll a toolbar that is too
small for its contents (see tests/toolbar_scroll.mjs).

Skipped when node isn't installed.
"""

import shutil
import subprocess
from pathlib import Path

import pytest

SCRIPT = Path(__file__).parent / "toolbar_scroll.mjs"


@pytest.mark.skipif(shutil.which("node") is None,
                    reason="node is not installed")
def test_toolbar_scroll():
    proc = subprocess.run(["node", str(SCRIPT)], capture_output=True,
                          text=True)
    assert proc.returncode == 0, (
        f"JS toolbar tests failed:\n{proc.stdout}\n{proc.stderr}")
    assert "all passed" in proc.stdout
