# Research notes and scope

Reviewed 18 December 2026. These references inform the questions below. The project has no institutional affiliation, endorsement, certification or claim of standards conformance.

| Source | Question carried into the design | Boundary |
| --- | --- | --- |
| [NIST NCCoE, agent identity and authorization concept paper](https://www.nccoe.nist.gov/sites/default/files/2026-02/accelerating-the-adoption-of-software-and-ai-agent-identity-and-authorization-concept-paper.pdf) | Who exercises a grant, and under which constraints? | Identity is supplied as a label. |
| [UK AI Security Institute, Inspect Sandboxing Toolkit](https://www.aisi.gov.uk/blog/the-inspect-sandboxing-toolkit-scalable-and-secure-ai-agent-evaluations) | Can the evaluation avoid consequential side effects? | Replay has no tool execution layer or sandbox. |
| [OWASP ASI02](https://genai.owasp.org/agentic-applications-2026/asi02-tool-misuse-and-exploitation/) and [ASI03](https://genai.owasp.org/agentic-applications-2026/asi03-identity-and-privilege-abuse/) | Can an action change while staying inside a broad permission? | Tests use preconstructed proposals. |
| [Microsoft AI Red Team, lessons from red teaming](https://www.microsoft.com/en-us/microsoft-cloud/blog/2025/01/14/enhancing-ai-safety-insights-and-lessons-from-red-teaming/) | Can a concrete failure become a repeatable engineering test? | No external red team has evaluated this project. |
| [AgentDojo](https://arxiv.org/abs/2406.13352) | Does the test set include useful behavior as well as denials? | No AgentDojo tasks or model success rates are reproduced. |
| [AP2 agent authorization](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/agent_authorization.md) | Does a proposed payment still fit the user's approved terms? | Replay uses no AP2 wire format, signatures or verifier. |

## Related work and name

[AuthorityLens: Rethinking LLM-Based Agent Systems Through the Lens of Authority](https://arxiv.org/abs/2609.32378) studies authority across system configurations and participants. **AuthorityLens Replay** is an independent Agent Authority Lab project. It evaluates fixed action snapshots and the sensitivity of a test suite to omitted checks. It has no connection to the authors and does not reproduce their metrics.

The practical contribution here is a small, inspectable [paired experiment](experiment.md) and a reusable coverage function. Exhaustive subset enumeration and testing by removing controls are established ideas. The result is confined to the published fixtures.
