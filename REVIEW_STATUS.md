# Release candidate 1 — review status

Baseline: Claude v0.6, 44.1/100, NO-GO. No new independent score is claimed. Findings implemented below still require external verification.

| Finding | Implementation / remaining validation |
|---|---|
| S-01 | Retry model reworked 2026-12-12: rejected requests are retried too, the queue holds two seconds of work, and an optional deadline-aware queue drops expired work. Tests check the policy ranking: small retry budget beats unbounded, breaker beats no protection, dropping expired work beats the breaker. Practitioner review remains. |
| S-02 | Health-aware routes and cache fallback; homepage and capacity lesson share Studio solver. |
| S-03 | Capacity can explore total failure, request bypass reasons explicit. Thin cache lesson removed from release scope. |
| S-04 | Zero capacity preserved; tested in Chromium fixture. |
| S-05 | One navigation shell, three lessons, one Studio. |
| S-06 | SVG graph with effective flow widths, offline/disconnected/saturated states, named components and visible limit. Usability study pending. |
| S-07 | Licenses confirmed by the owner (MIT code, CC BY 4.0 content). Contribution, security and conduct files, PR and issue templates. CI runs on GitHub. |
| S-08 | Capacity lesson rebuilt; unfinished cache/data/agent and duplicate Studio removed from candidate. Prior versions retained separately. |
| S-09 | Contrast tokens, input borders, theme state, skip link, less frequent announcements; full axe and manual readers pending. |
| S-10 | Compact sticky result strips; physical mobile and focus visibility verification pending. |
| S-11 | Synchronous same-origin theme init; actual slow-load trace pending. |
| S-12 | RTT label, cache miss overhead, optional gateway and bypass reasons corrected; animation not included. |
| S-13 | Readable source, shared capacity model and documented graph contract. Time/latency models intentionally separate. Full input/schema audit pending. |
| S-14 | Four model suites and browser integration suite; CI and mutation testing remain unverified. |
| S-15 | Strict same-origin script/style CSP, no inline executable code or innerHTML, pinned Actions; actual HTTP CSP verification pending. |
| S-16 | Interactive home, restrained hierarchy, no premature search. |
| S-17 | Local lesson completion, connected next steps. Retention unvalidated. |
| S-18 | Shared diagram language, semantic colors, monospace metrics, system fonts. Identity/user review pending. |
| S-19 | Studio defaults to failed capacity scenario and supports multiple outages. |
| S-20 | Positioning narrowed to engineering learners; independent interviews pending. |

## Executed checks

As of 2026-12-12, on GitHub Actions:

- Node 22: all four model test files pass, including 396 builder conservation cases, 325 shared capacity scenarios, 108 failure-policy scenarios and request path assertions. JavaScript syntax checks pass.
- Browser suite over real HTTP in Chromium, Firefox and WebKit: 36 runs each (6 pages, 3 widths, 2 themes), with targeted interactions, no page errors, no page-level horizontal overflow, and axe-core accessibility checks with no violations. Every page sets its Content Security Policy in a meta tag, and the tests run with it in place.

Not yet done: physical devices, manual screen-reader testing, real users, and an independent practitioner review of the models. These are the remaining steps before a 1.0 release.
