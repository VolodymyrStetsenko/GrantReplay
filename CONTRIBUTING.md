# Contributing to Agent Authority Lab

Use synthetic data only. Include an allowed example, a denial and the exact failed controls for a new rule. Explain what observation would change the result. Report sensitive issues through [the security policy](SECURITY.md).

## Local checks

From the repository root, run `python3 verify.py` with Python 3.11+ and Node.js 22+. This runs the Python case and policy tests, the Node tests and the build comparison without downloading packages. The runner exits on failure and prints which checks ran.

For the full browser pass, run `python3 verify.py --browser` with Chrome installed. Set the CHROME environment variable to its executable path if needed. The browser tests run against a temporary copy of the HTML with assertions appended.

### Check a real download

Open replay/index.html. With Amount drift selected, disable Exact action and export the replay. From the project root, run `node replay/cli.mjs /path/to/replay.json` with the actual download path. Expect DENY, reason binding and exit code 1. Select Enable all, enter `25.00`, export again and run the CLI against the new file. Expect ALLOW, field status equivalent and exit code 0. The switches affect only the simulation.

### Individual checks and optional developer tools

Use the following commands to regenerate the page, inspect individual suites or run lint, type checks and pytest. Installing the development dependencies needs a package source.

```sh
node replay/build.mjs
node replay/build.mjs --check
node --test replay/tests/replay.test.mjs
node replay/tests/browser.mjs
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -e '.[dev]'
ruff check src tests
mypy src
pytest -q
agent-authority-case --output /tmp/trace.json >/dev/null
diff -u evidence/recipient-substitution-001/trace.json /tmp/trace.json
```

The browser check uses google-chrome by default. It checks all scenarios, simulation switches, export blob, invalid input and the matrix at two requested window widths. In GitHub Actions pytest invokes this check automatically. Local pytest runs it when CHROME is set.

Edit the engine, fixtures or files in replay/web and regenerate replay/index.html. The build embeds local code and styles without fetching dependencies. Commit the regenerated page. Never edit only the generated copy. Before publishing, compare the exported JSON with the CLI input and inspect a narrow layout manually.
