// Run the distributed page with assertions appended only in a temporary copy.
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {pathToFileURL} from "node:url";

function checkPage() {
  const get = id => document.getElementById(id);
  function expect(value, name) {
    if (!value) throw Error(name);
  }
  try {
    expect(get("matrix").children.length === 64, "policy matrix");
    get("binding").click();
    expect(get("sim").textContent === "ALLOW" && get("decision").textContent === "DENY", "ablation");
    get("restore").click();
    for (const [value, decision] of [["25.00", "ALLOW"], ["0", "INVALID"], ["75", "DENY"]]) {
      get("field-amount").value = value;
      get("field-amount").dispatchEvent(new Event("input"));
      expect(get("decision").textContent === decision, value);
      expect(get("download").disabled === (decision === "INVALID"), "export state");
    }
    let exported;
    URL.createObjectURL = blob => { exported = blob; return "blob:test"; };
    HTMLAnchorElement.prototype.click = () => {};
    get("download").click();
    expect(exported instanceof Blob && exported.size > 0, "export blob");
    get("delisted").click();
    expect(get("stats").textContent.includes("undetected"), "coverage gap");
    get("matrix").firstElementChild.click();
    expect(get("sim").textContent === "ALLOW", "empty subset");
    for (let i = 0; i < 18; i++) {
      get("scenario").selectedIndex = i;
      get("scenario").dispatchEvent(new Event("change"));
      const expected = [1, 2, 12, 15].includes(i) ? "ALLOW" : "DENY";
      expect(get("decision").textContent === expected, "case " + i);
      expect(document.documentElement.scrollWidth <= window.innerWidth, "overflow " + i);
    }
    document.body.dataset.check = "passed";
  } catch (err) {
    document.body.dataset.check = err.message;
  }
}

const dir = mkdtempSync(join(tmpdir(), "authority-replay-"));
try {
  const file = join(dir, "test.html");
  const html = readFileSync("replay/index.html", "utf8");
  writeFileSync(file, html.replace("</script>", () => "\n(" + checkPage.toString() + ")();</script>"));
  for (const width of [1280, 375]) {
    const run = spawnSync(process.env.CHROME || "google-chrome", [
      "--headless", "--disable-background-networking", "--disable-dev-shm-usage",
      "--user-data-dir=" + join(dir, "profile"), "--window-size=" + width + ",960",
      "--dump-dom", pathToFileURL(file).href,
    ], {encoding: "utf8", timeout: 30000});
    if (run.error) throw run.error;
    const tag = run.stdout.match(/<body[^>]*>/)?.[0];
    if (run.status || tag !== '<body data-check="passed">') {
      throw Error("Browser test failed at " + width + ": " + tag + "\n" + run.stderr.slice(-1400));
    }
    console.log("Browser checks passed at width " + width);
  }
} finally {
  rmSync(dir, {recursive: true, force: true});
}
