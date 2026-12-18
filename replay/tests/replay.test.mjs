import {test} from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {cases} from "../cases.mjs";
import {controls, evaluate, coverage, units} from "../engine.mjs";

const expected = [
  "binding", "", "", "binding", "binding", "budget", "once", "window", "identity",
  "identity", "binding scope", "binding", "", "binding scope", "binding", "",
  "binding window scope budget", "scope",
];
const inputs = cases.map(c => c.input);
const clean = () => structuredClone(inputs[1]);
test("every fixture has an independent expectation", () => assert.equal(expected.length, inputs.length));
cases.forEach(({title, input}, i) => test(title, () => {
  const copy = structuredClone(input);
  const result = evaluate(input);
  assert.equal(result.failed.join(" "), expected[i]);
  assert.equal(result.decision, expected[i] ? "DENY" : "ALLOW");
  assert.deepEqual(copy, input);
}));
test("strict quantities, precision and equivalence", () => {
  for (const value of [1, "01", "0.0000001", "1e4", "1.", ".1", " 5", "-1", "NaN", "1\n", "１２"]) {
    assert.throws(() => units(value));
  }
  assert.equal(units("999999999999.999999"), 999999999999999999n);
  assert.equal(evaluate(inputs[2]).fields.at(-1).status, "equivalent");
  const c = clean();
  c.state.spent = "75";
  assert.equal(evaluate(c).decision, "ALLOW");
  c.state.spent = "75.000001";
  assert.deepEqual(evaluate(c).failed, ["budget"]);
});
test("half-open time and separation of duties", () => {
  const c = clean();
  for (const now of [9, 10, 19, 20]) {
    c.state.now = now;
    assert.equal(evaluate(c).decision, [10, 19].includes(now) ? "ALLOW" : "DENY");
  }
  c.policy.reviewer = c.grant.reviewer = c.grant.actor;
  assert.ok(evaluate(c).failed.includes("identity"));
});
test("reject malformed records instead of silently skipping fields", () => {
  for (const mutate of [
    c => delete c.grant.id, c => c.kind = "__proto__", c => c.policy.limit = 100,
    c => c.approved.amount = "0", c => c.state.now = 1.5, c => c.grant.start = 20,
    c => c.state.used = null, c => c.proposed.asset = "USD", c => c.proposed.extra = 1,
    c => c.policy.targets = ["*"], c => c.state.actor = "", c => c.approved = [],
  ]) {
    const c = clean();
    mutate(c);
    assert.throws(() => evaluate(c), TypeError);
  }
});
test("every subset is exercised, delisting closes a coverage gap", () => {
  const partial = coverage(inputs.slice(0, -1));
  assert.deepEqual(partial.minimal, [Object.keys(controls).filter(k => k !== "scope")]);
  const complete = coverage(inputs);
  assert.equal(complete.denials, 14);
  assert.equal(complete.sweep.length, 64);
  assert.equal(complete.sweep.filter(s => !s.missed).length, 1);
  assert.deepEqual(complete.minimal, [Object.keys(controls)]);
  assert.deepEqual(coverage([inputs[10]]).minimal, [["binding"], ["scope"]]);
  assert.deepEqual(coverage([clean()]).minimal, [[]]);
});
test("deterministic CLI output and exit codes", () => {
  function run(arg) {
    return spawnSync(process.execPath, ["replay/cli.mjs", arg], {encoding: "utf8"});
  }
  const denied = run("replay/examples/drift.json");
  assert.equal(denied.status, 1);
  assert.deepEqual(JSON.parse(denied.stdout), evaluate(inputs[0]));
  assert.equal(run("replay/examples/allow.json").status, 0);
  assert.equal(run("README.md").status, 2);
  assert.equal(run("--suite").status, 0);
  assert.deepEqual(JSON.parse(run("--coverage").stdout), coverage(inputs));
});

import {parseCase} from "../parse.mjs";
test("duplicate keys including escaped forms", () => {
  assert.throws(() => parseCase('{"grant":{"id":"1","\\u0069d":"2"}}'), /Duplicate/);
  assert.deepEqual(parseCase(JSON.stringify(inputs)), inputs);
});

test("published counts follow independently from the fixture expectations", () => {
  for (const n of [17, 18]) {
    const {sweep} = coverage(inputs.slice(0, n));
    assert.equal(sweep.filter(item => item.missed === 0).length, n === 17 ? 2 : 1);
    for (const {enabled, missed} of sweep) {
      const predicted = expected.slice(0, n).filter(row =>
        row && !row.split(" ").some(id => enabled.includes(id)));
      assert.equal(missed, predicted.length);
    }
  }
});

test("user-provided suite goes through CLI validation", async () => {
  const {mkdtempSync, writeFileSync, rmSync} = await import("node:fs");
  const {tmpdir} = await import("node:os");
  const {join} = await import("node:path");
  const dir = mkdtempSync(join(tmpdir(), "replay-"));
  try {
    const path = join(dir, "suite.json");
    const run = () => spawnSync(process.execPath, ["replay/cli.mjs", "--coverage", path],
      {encoding: "utf8"});
    writeFileSync(path, JSON.stringify(inputs));
    const report = run();
    assert.equal(report.status, 0);
    assert.deepEqual(JSON.parse(report.stdout), coverage(inputs));
    for (const bad of ["[]", "null", " ".repeat(65537), "[{}]"]) {
      writeFileSync(path, bad);
      assert.equal(run().status, 2);
    }
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});
