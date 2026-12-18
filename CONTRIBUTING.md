# Contributing to Agent Authority Lab

Use synthetic data only. Include an allowed example, a denial and the exact failed controls for a new rule. Explain what observation would change the result. Report sensitive issues through [the security policy](SECURITY.md).

## Local checks

Run from the project root with Node.js 22+ and Python 3.11 or 3.12.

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

The browser check uses google-chrome by default. Set CHROME to the path of a Chrome binary to override it. It launches a temporary local page with assertions for all scenarios, the simulation switches, export blob, invalid input and the matrix. It requests two window widths. In GitHub Actions pytest invokes this check automatically. Local pytest runs it when CHROME is set.

Edit the engine, fixtures or files in replay/web and regenerate replay/index.html. The build embeds local code and styles without fetching dependencies. Commit the regenerated page. Never edit only the generated copy. Before publishing, compare the exported JSON with the CLI input and inspect a narrow layout manually.
