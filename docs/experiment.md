# When two checks hide a missing test

A payment to a different, disallowed recipient fails two rules. Its destination differs from the approval and the current target list excludes it. A regression test that only asserts DENY still passes if either check disappears.

## Method

Hold each fixture's environment constant. Let F be the set of failed checks returned by the full evaluator for one case. With enabled controls S, the simulator denies exactly when S intersects F. This works because the six predicates are independent of which controls are switched on. A policy with priority rules or side effects would need a different algorithm.

Enumerate the 64 subsets in bit-mask order. Count full-policy denials that become allows. A subset with zero misses preserves every observed decision since dropping a check cannot add a denial in this model. Keep only inclusion-minimal preserving sets. Each proper subset has a smaller mask and has already been considered.

## Observations

| Removed control, all others enabled | Missed denials among 18 | Example that changes |
| --- | ---: | --- |
| Exact action | 5 | Amount drift |
| Actor and reviewer | 2 | Different actor |
| Validity window | 1 | Expired grant |
| Single use | 1 | Previously used grant |
| Allowed targets | 1 | Recipient delisted |
| Cumulative budget | 1 | Budget exhausted |

Three further denials fail multiple controls and survive every single removal. Four examples are allowed, including a formatting-only amount change.

With the first 17 fixtures, every target failure also fails exact action. Both the full set and the set without target scope preserve all decisions. Fixture 18 holds the approved action fixed while removing the treasury from the current target list. Only scope now fails. This is the sole new witness required for that gap.

## Reproduce both suites

Run from the repository root with Node.js 22+.

```sh
node --input-type=module <<'JS'
import {cases} from './replay/cases.mjs'
import {coverage} from './replay/engine.mjs'
for (const n of [17, 18]) {
  const result = coverage(cases.slice(0,n).map(c => c.input))
  console.log(n, result.denials, result.sweep.filter(s => s.missed === 0).length)
  console.table(result.sweep.filter(s => s.enabled.length === 5))
}
JS
```

Expected summaries are `17 13 2` and `18 14 1`. Tests also assert explicit reason lists independently of the subset comparison.

## Interpretation

A missing witness is a reason to improve a test suite. Never remove a control solely because this finite suite cannot distinguish it. The full policy can itself be incorrect. These synthetic snapshots do not sample agent behavior, measure prevalence, model concurrent execution or establish completeness. The matrix measures removal of entire checks, leaving changes inside a check to separate boundary tests.
