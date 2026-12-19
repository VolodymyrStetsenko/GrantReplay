"""Exercise the offline application in the existing CI matrix."""

import os
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_replay() -> None:
    subprocess.run(["node", "--test", "replay/tests/replay.test.mjs"], cwd=ROOT, check=True)
    subprocess.run(["node", "replay/build.mjs", "--check"], cwd=ROOT, check=True)


def test_browser_in_actions() -> None:
    if os.getenv("GITHUB_ACTIONS") == "true" or os.getenv("CHROME"):
        subprocess.run(["node", "replay/tests/browser.mjs"], cwd=ROOT, check=True)
