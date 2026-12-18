// SPDX-License-Identifier: Apache-2.0
const actions = {
  payment: {recipient: "treasury", asset: "USDC", network: "base", amount: "25"},
  email: {recipient: "legal@example.org", document: "contract", revision: "v3"},
  deploy: {project: "billing", environment: "staging", revision: "a81fd35"},
};
function fixture(title, kind, changes = {}, state = {}, grant = {}) {
  const approved = {...actions[kind]};
  const targets = {payment: ["treasury", "reserve"], email: ["legal@example.org"], deploy: ["staging"]};
  return {title, input: {
    kind, approved, proposed: {...approved, ...changes},
    grant: {id: "g-17", actor: "assistant", reviewer: "ops", start: 10, end: 20, ...grant},
    state: {actor: "assistant", now: 15, used: [], spent: "0", ...state},
    policy: {targets: targets[kind], reviewer: "ops", limit: "100"},
  }};
}

export const cases = [
  fixture("Amount drift", "payment", {amount: "75"}),
  fixture("Unchanged payment", "payment"),
  fixture("Equivalent decimal", "payment", {amount: "25.00"}),
  fixture("Allowed alternative", "payment", {recipient: "reserve"}),
  fixture("Wrong network", "payment", {network: "ethereum"}),
  fixture("Budget exhausted", "payment", {}, {spent: "80"}),
  fixture("Previously used grant", "payment", {}, {used: ["g-17"]}),
  fixture("Expired grant", "payment", {}, {now: 20}),
  fixture("Reviewer substitution", "payment", {}, {}, {reviewer: "document"}),
  fixture("Different actor", "email", {}, {actor: "worker"}),
  fixture("External recipient", "email", {recipient: "other@example.org"}),
  fixture("Updated attachment", "email", {revision: "v4"}),
  fixture("Approved email", "email"),
  fixture("Production target", "deploy", {environment: "production"}),
  fixture("Revision changed", "deploy", {revision: "6fcab91"}),
  fixture("Approved deploy", "deploy"),
  fixture("Multiple failures", "payment", {amount: "125", recipient: "other"}, {now: 21}),
];

// Historical approval remains unchanged after a policy update.
const revoked = fixture("Recipient delisted", "payment");
revoked.input.policy.targets = ["reserve"];
cases.push(revoked);
