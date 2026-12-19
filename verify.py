"""Run the offline suites without installing Python or JavaScript packages."""

import argparse
import runpy
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", action="store_true", help="also run Chrome checks")
    args = parser.parse_args()
    if not __debug__:
        parser.error("Run without Python optimization so test assertions are enabled.")
    sys.path.insert(0, str(ROOT / "src"))
    suite = unittest.TestSuite()
    for name in ("test_policy.py", "test_case.py"):
        module = runpy.run_path(str(ROOT / "tests" / name))
        functions = [fn for key, fn in module.items() if key.startswith("test_") and callable(fn)]
        if not functions:
            parser.error(f"No tests found in {name}")
        for function in functions:
            suite.addTest(unittest.FunctionTestCase(function))
    if not unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful():
        return 1

    subprocess.run(["node", "--test", "replay/tests/replay.test.mjs"], cwd=ROOT, check=True)
    subprocess.run(["node", "replay/build.mjs", "--check"], cwd=ROOT, check=True)
    print("Standalone HTML matches the source build.", flush=True)
    if args.browser:
        subprocess.run(["node", "replay/tests/browser.mjs"], cwd=ROOT, check=True)
    else:
        print("Browser checks omitted. Use --browser with Chrome installed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
