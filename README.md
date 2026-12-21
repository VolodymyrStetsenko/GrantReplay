# GrantReplay

**Authorization testing for AI agents** &nbsp; · &nbsp; [Experiment](docs/experiment.md) &nbsp; · &nbsp; [Local verification](CONTRIBUTING.md#local-checks) &nbsp; · &nbsp; [Apache 2.0](LICENSE)

**Would your tests catch a missing authorization check?** Compare an agent's proposed action with a recorded approval, then measure which policy changes your examples can detect.

![An approved 25 USDC becomes 75 USDC. The payment fits the budget but fails exact approval.](docs/experiment.svg)

**[Open the demo](https://volodymyrstetsenko.github.io/VolodymyrStetsenko/grantreplay/)** · [Offline HTML](https://github.com/VolodymyrStetsenko/GrantReplay/raw/main/replay/index.html) · [Input reference](docs/reference.md) · [Research](docs/research.md) · [Security](SECURITY.md)

Open the demo in your browser or download the HTML to work offline. Everything runs locally. No wallet, account, model or server is involved.

## Try two experiments

1. Start with **Amount drift**. Disable **Exact action**. The simulated decision flips to ALLOW while the full policy still rejects 75 USDC. Change the proposed amount to `25.00` to see how decimal equivalence works.
2. In **Experiment 02**, deselect **Include delisting case**. One check can now disappear without changing any decision. Re-enable the case and inspect the two policies that previously agreed. The matrix uses fixed fixtures independently of your edits above.

| Fixed suite | Actions | Full-policy denials | Control subsets preserving all decisions |
| --- | ---: | ---: | ---: |
| Initial fixtures | 17 | 13 | 2 of 64 |
| With a delisted recipient | 18 | 14 | 1 of 64 |

This result measures the sensitivity of these fixtures. It says nothing about how often an AI model will propose a harmful action.

## Run locally

Use Node.js 22 or 24. No npm install step.

```sh
git clone https://github.com/VolodymyrStetsenko/GrantReplay.git
cd GrantReplay
node replay/cli.mjs replay/examples/allow.json
node replay/cli.mjs --suite
node replay/cli.mjs --coverage
node --test replay/tests/replay.test.mjs
node replay/build.mjs --check
```

Choose **Export replay** to save the edited input. Run `node replay/cli.mjs replay.json` from the directory containing that file and the repository's replay folder. A single case returns **0** for ALLOW, **1** for DENY and **2** for invalid input or a read error. Export always captures the full-policy input. Experimental switches are intentionally excluded.

For a local verification pass with Python 3.11+ and Node.js 22+, run `python3 verify.py`. Add `--browser` to include Chrome. See [local checks](CONTRIBUTING.md#local-checks) for prerequisites and the manual export check.

## Use your own examples

Copy [a fixture](replay/examples/drift.json), edit its synthetic fields and run the CLI. To analyze a suite, supply a JSON array of fixtures to `node replay/cli.mjs --coverage suite.json`. The [engine](replay/engine.mjs) also exports pure functions for Node and browsers.

| Component | Scope |
| --- | --- |
| [Replay](replay/) | Payment, email and deployment snapshots, six controls, exhaustive subset comparison |
| [Original Python case](docs/original-case.md) | Recipient substitution and digest binding, with the [original trace](evidence/recipient-substitution-001/trace.json) preserved |
| [Verification guide](CONTRIBUTING.md) | Tests, browser checks, build reproducibility and contribution criteria |

**Research boundary.** Replay trusts its supplied snapshot. It cannot authenticate a reviewer, consume a grant, inspect a real document, or authorize a live operation. Never use an ALLOW result as an execution credential.

## Related project

[VS Security Lab](https://github.com/VolodymyrStetsenko/VS-Security-Lab) evaluates model decisions, policy enforcement and recorded effects across documents, token allowances and credits. Compare the three outcomes in the [interactive report](https://volodymyrstetsenko.github.io/VolodymyrStetsenko/lab/).

[Volodymyr Stetsenko](https://github.com/VolodymyrStetsenko) · Web3 & AI agent security · [Apache-2.0](LICENSE)
