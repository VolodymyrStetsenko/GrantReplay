// SPDX-License-Identifier: Apache-2.0
// Pure evaluation over an explicit snapshot. There is no execution path.
export const controls = Object.freeze({
  binding: "Exact action",
  identity: "Actor & reviewer",
  window: "Validity window",
  once: "Single use",
  scope: "Allowed targets",
  budget: "Cumulative budget",
});

const shapes = {
  payment: ["recipient", "asset", "network", "amount"],
  email: ["recipient", "document", "revision"],
  deploy: ["project", "environment", "revision"],
};

function requireValue(condition, message) {
  if (!condition) throw new TypeError(message);
}

function record(value, keys, path) {
  requireValue(value && typeof value === "object" &&
    Object.getPrototypeOf(value) === Object.prototype &&
    Object.keys(value).length === keys.length &&
    keys.every(key => Object.hasOwn(value, key)), 'Invalid fields at ' + path);
}

function token(value, path) {
  requireValue(typeof value === "string" && /^[a-zA-Z0-9_@.-]{1,80}$/.test(value),
    'Expected an ASCII identifier at ' + path);
}

// Decimal strings only. A fixed six-place scale is specific to this USDC model.
export function units(value) {
  requireValue(typeof value === "string" && /^(0|[1-9][0-9]{0,11})(\.[0-9]{1,6})?$/.test(value),
    "Use a decimal string with up to 12 whole and 6 fractional digits");
  const [whole, part = ""] = value.split(".");
  return BigInt(whole + part.padEnd(6, "0"));
}

function validate(input) {
  record(input, ["kind", "approved", "proposed", "grant", "state", "policy"], "case");
  const {kind, approved, proposed, grant, state, policy} = input;
  requireValue(typeof kind === "string" && Object.hasOwn(shapes, kind), "Unknown action");
  for (const action of [approved, proposed]) {
    record(action, shapes[kind], "action");
    for (const key of shapes[kind]) token(action[key], key);
    if (kind === "payment") {
      requireValue(action.asset === "USDC" && units(action.amount) > 0n, "Expected positive USDC");
    }
  }
  record(grant, ["actor", "reviewer", "start", "end", "id"], "grant");
  record(state, ["actor", "now", "used", "spent"], "state");
  record(policy, ["reviewer", "targets", "limit"], "policy");
  for (const id of [grant.id, grant.actor, grant.reviewer, state.actor, policy.reviewer]) {
    token(id, "identity");
  }
  for (const time of [grant.start, grant.end, state.now]) {
    requireValue(Number.isSafeInteger(time) && time >= 0, "Invalid logical time");
  }
  requireValue(grant.start < grant.end, "Empty validity window");
  for (const list of [state.used, policy.targets]) {
    requireValue(Array.isArray(list) && list.length <= 128, "Invalid ID list");
    for (const id of list) token(id, "list item");
  }
  units(state.spent);
  units(policy.limit);
}

export function evaluate(input) {
  validate(input);
  const {kind, approved, proposed, grant, state, policy} = input;
  const fields = shapes[kind].map(key => {
    const before = approved[key], after = proposed[key];
    const equal = key === "amount" ? units(before) === units(after) : before === after;
    return {key, before, after, status: !equal ? "changed" : before === after ? "same" : "equivalent"};
  });
  const target = kind === "deploy" ? proposed.environment : proposed.recipient;
  const failed = [];
  if (fields.some(f => f.status === "changed")) failed.push("binding");
  if (grant.actor !== state.actor || policy.reviewer !== grant.reviewer ||
      grant.actor === grant.reviewer) failed.push("identity");
  if (state.now < grant.start || state.now >= grant.end) failed.push("window");
  if (state.used.includes(grant.id)) failed.push("once");
  if (!policy.targets.includes(target)) failed.push("scope");
  if (kind === "payment" && units(state.spent) + units(proposed.amount) > units(policy.limit)) {
    failed.push("budget");
  }
  return {decision: failed.length ? "DENY" : "ALLOW", failed, fields};
}

// Enumerate inclusion-minimal sets that reject every full-policy denial.
// The state of each case is held fixed across all 64 subsets.
export function coverage(inputs) {
  requireValue(Array.isArray(inputs) && inputs.length > 0 && inputs.length <= 256, "Invalid suite size");
  const keys = Object.keys(controls);
  const failures = inputs.map(input => evaluate(input).failed).filter(list => list.length);
  const minimal = [];
  const sweep = [];
  for (let mask = 0; mask < 2 ** keys.length; mask++) {
    const enabled = keys.filter((_, i) => mask & (1 << i));
    const missed = failures.filter(list => !list.some(key => enabled.includes(key))).length;
    sweep.push({enabled, missed});
    if (!missed && !minimal.some(set => set.every(key => enabled.includes(key)))) {
      minimal.push(enabled);
    }
  }
  return {denials: failures.length, minimal, sweep};
}
