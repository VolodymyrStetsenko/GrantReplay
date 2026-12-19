# Security Policy

## Supported version

Security fixes are applied to the latest revision on the default branch.

## Reporting

Report vulnerabilities privately through GitHub Security Advisories. Do not open a public issue for credential exposure, unsafe file handling, approval bypass, policy bypass, or authorization defects.

Include the affected revision, impact, reproduction steps, and a minimal synthetic fixture. Do not submit private keys, credentials, production transaction data, private prompts, or confidential agent traces.

## Operational boundary

This repository is a synthetic research lab. It does not sign or execute transactions and must not be placed in a production authorization path without a separate system-level security review.

## Replay

The browser and CLI compare synthetic snapshots. They do not verify signatures or maintain state. Treat exported files as untrusted input. Keep personal information, secrets and real production traces out of the playground. See the [trust assumptions](docs/reference.md#trust-assumptions).
