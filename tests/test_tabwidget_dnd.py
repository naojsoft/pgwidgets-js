"""Run the JS-side TabWidget tab drag tests under node.

Covers inserting tabs at a position, reordering them, moving them between
TabWidgets of a group and detaching them, with the drags simulated on a
minimal fake DOM (see tests/tabwidget_dnd.mjs).

Skipped when node isn't installed.
"""

import shutil
import subprocess
from pathlib import Path

import pytest

SCRIPT = Path(__file__).parent / "tabwidget_dnd.mjs"


@pytest.mark.skipif(shutil.which("node") is None,
                    reason="node is not installed")
def test_tabwidget_dnd():
    proc = subprocess.run(["node", str(SCRIPT)], capture_output=True,
                          text=True)
    assert proc.returncode == 0, (
        f"JS TabWidget tests failed:\n{proc.stdout}\n{proc.stderr}")
    assert "all passed" in proc.stdout
