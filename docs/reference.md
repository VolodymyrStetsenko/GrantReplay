# Replay input and API

[Example input](../replay/examples/allow.json) · [Implementation](../replay/engine.mjs)

Use synthetic data. A case is one JSON object containing exactly the six keys below. The CLI accepts UTF-8 regular files up to 64 KiB and rejects duplicate object keys. Supply at most 256 cases in a nonempty array for coverage. Use ordinary JSON data in the JavaScript API.

| Field | Meaning |
| --- | --- |
| kind | One of payment, email, deploy. Shared by both actions. |
| approved | Action recorded by the trusted reviewer |
| proposed | Same shape, supplied by the agent |
| grant | id, actor, reviewer, start and end |
| state | actor, now, used (grant IDs), spent (decimal string) |
| policy | reviewer, targets (IDs), limit (decimal string) |

Identifiers are case-sensitive ASCII strings of 1–80 letters, digits or characters from `_.@-`. Lists hold up to 128 identifiers. Time values are nonnegative safe integers in logical ticks. Use plain integer literals. The CLI uses JavaScript JSON number semantics. All monetary quantities are decimal strings with up to 12 whole digits and 6 fractional digits. No exponent, sign or redundant leading zero is accepted.

| Action | Required keys | Policy target |
| --- | --- | --- |
| payment | recipient, asset (USDC), network, amount (positive) | recipient |
| email | recipient, document, revision | recipient |
| deploy | project, environment, revision | environment |

Identifiers are labels. A revision label cannot establish artifact integrity. The model assumes an exact approval of these fields under a single action kind. It has no chain or email address parser.

## Controls and evidence

1. **binding** compares every field. Decimal amounts use integer millionths, so 25 and 25.00 are equivalent. Other fields use literal equality. The separate Python case hashes the amount string literally. The two formats are intentionally incompatible.
2. **identity** requires the recorded actor to match the caller, the reviewer to match policy and both roles to differ.
3. **window** requires start ≤ now < end with start < end.
4. **once** rejects a grant ID already in state.used.
5. **scope** checks the proposed target against the current list.
6. **budget** checks spent + proposed amount ≤ limit for payments. Other kinds ignore this check but still require valid spent and limit strings.

`evaluate(input)` returns decision, failed control IDs in the order above, and fields with key, before, after and status (same, equivalent or changed). Malformed data raises TypeError. No decision should be inferred from an error.

`coverage(inputs)` returns denials, minimal preserving sets and sweep entries with enabled controls and missed denials. It performs no writes. CLI suite and coverage modes exit zero on successful analysis regardless of observed denials.

## Trust assumptions

Only the proposed fields are modeled as untrusted. The trusted harness supplies the kind, approved action, grant, current state and policy. Anyone editing a JSON file can change all of them. Nothing is signed. No clock, revocation service, identity provider or budget ledger is consulted. Repeating the same input produces the same decision. No state advances.

A real integration would need independently authenticated context and integrity protection, an authoritative clock, durable atomic consumption and accounting, binding to the exact operation ultimately executed, and a reviewed execution boundary. This package implements none of those services.
