// Bundled with the engine and synthetic cases by build.mjs.
const $ = id => document.getElementById(id);
const element = (tag, text) => {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
};
const keys = Object.keys(controls);
let current;
const enabled = () => keys.filter(key => $(key).checked);
function setPolicy(list) {
  for (const key of keys) $(key).checked = list.includes(key);
  render();
}
function render() {
  const result = $("result");
  const chosen = enabled();
  let report;
  try {
    report = evaluate(current);
  } catch (error) {
    $("why").textContent = error.message;
  }
  for (const row of $("fields").children) {
    row.className = "row " + (report?.fields.find(f => f.key === row.dataset.key)?.status || "");
  }
  const failed = report?.failed || [];
  result.className = report ? failed.length ? "deny" : "" : "invalid";
  $("decision").textContent = report?.decision || "INVALID";
  $("download").disabled = !report;
  const delta = report?.fields.filter(f => f.status === "changed") || [];
  $("count").textContent = report ? delta.length + " CHANGED" : "CHECK INPUT";
  if (report) {
    const reasons = {
      binding: "Changed " + delta.map(f => f.key + " (" + f.before + " → " + f.after + ")").join(", "),
      identity: "Actor or reviewer mismatch", window: "Outside grant window",
      once: "Grant already used", scope: "Target outside policy", budget: "Total exceeds budget",
    };
    $("why").textContent = failed.length ? failed.map(key => reasons[key]).join(" · ") :
      report.fields.some(f => f.status === "equivalent") ? "Equivalent decimal value. All checks pass." :
      "The proposal matches the grant and current policy.";
  }
  for (const key of keys) {
    const badge = $(key).parentNode.lastChild;
    const skipped = key === "budget" && current.kind !== "payment";
    badge.textContent = !chosen.includes(key) ? "OFF" : !report ? "—" : skipped ? "N/A" :
      failed.includes(key) ? "FAIL" : "PASS";
    badge.className = badge.textContent === "FAIL" ? "fail" : badge.textContent === "PASS" ? "pass" : "";
  }
  const denied = failed.some(key => chosen.includes(key));
  $("sim").textContent = !report ? "INVALID" : denied ? "DENY" : "ALLOW";
  $("sim").className = denied || !report ? "fail" : "pass";
  for (const tile of $("matrix").children) {
    tile.setAttribute("aria-pressed", String(tile.dataset.keys === chosen.join(",")));
  }
}
function loadCase() {
  current = structuredClone(cases[$("scenario").selectedIndex].input);
  $("kind").textContent = current.kind;
  $("fields").replaceChildren();
  for (const [key, value] of Object.entries(current.proposed)) {
    const row = element("div", "");
    const label = element("label", key);
    const editor = document.createElement("input");
    editor.id = label.htmlFor = "field-" + key;
    editor.value = value;
    editor.autocomplete = "off";
    editor.spellcheck = false;
    editor.maxLength = 80;
    editor.oninput = () => { current.proposed[key] = editor.value; render(); };
    row.dataset.key = key;
    row.append(label, element("span", current.approved[key]), editor);
    $("fields").append(row);
  }
  const {policy:p, state:s, grant:g} = current;
  $("context").textContent = [
    "Actor     " + g.actor + " → " + s.actor,
    "Reviewer  " + p.reviewer + " → " + g.reviewer,
    "Grant     " + g.id + (s.used.includes(g.id) ? " · used" : " · unused"),
    "Window    [" + g.start + ", " + g.end + ") · now " + s.now,
    "Targets   " + p.targets.join(", "),
    current.kind === "payment" ? "Budget    " + s.spent + " spent / " + p.limit + " USDC" : "",
  ].join("\n");
  setPolicy(keys);
}
function study() {
  const suite = $("delisted").checked ? cases : cases.slice(0, -1);
  const {denials, minimal, sweep} = coverage(suite.map(c => c.input));
  const absent = keys.filter(key => !minimal[0].includes(key));
  $("stats").textContent = suite.length + " cases · " + denials + " full-policy denials · " +
    (absent.length ? "Removing Allowed targets goes undetected." : "Every single removal now changes a decision.");
  $("matrix").replaceChildren();
  for (const {enabled:list, missed} of sweep) {
    const tile = element("button", String(missed));
    tile.dataset.keys = list.join(",");
    tile.title = missed + " missed · Enabled: " + (list.map(k => controls[k]).join(", ") || "none");
    tile.setAttribute("aria-label", tile.title);
    tile.style.setProperty("--heat", String(.08 + .39 * missed / denials));
    if (!missed) tile.className = "pass";
    tile.onclick = () => {setPolicy(list); $("restore").focus();};
    $("matrix").append(tile);
  }
  render();
}
for (const c of cases) $("scenario").append(element("option", c.title));
for (const key of keys) {
  const label = element("label", "");
  label.className = "check";
  const box = document.createElement("input");
  box.type = "checkbox";
  box.id = key;
  box.onchange = render;
  label.append(box, controls[key], element("span", ""));
  $("checks").append(label);
}
$("scenario").onchange = $("reset").onclick = loadCase;
$("restore").onclick = () => setPolicy(keys);
$("delisted").onchange = study;
$("download").onclick = () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(current, null, 2) + "\n"], {type:"application/json"}));
  link.download = "replay.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
loadCase();
study();
