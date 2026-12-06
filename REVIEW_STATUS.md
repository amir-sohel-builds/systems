# Release candidate 1 — review status

Baseline: Claude v0.6, 44.1/100, NO-GO. No new independent score is claimed. Findings implemented below still require external verification.

| Finding | Implementation / remaining validation |
|---|---|
| S-01 | Rebuilt bounded retry/deadline model in v0.7; tests include breaker-only comparison, healthy baseline and recovery. Practitioner review remains. |
| S-02 | Health-aware routes and cache fallback; homepage and capacity lesson share Studio solver. |
| S-03 | Capacity can explore total failure, request bypass reasons explicit. Thin cache lesson removed from release scope. |
| S-04 | Zero capacity preserved; tested in Chromium fixture. |
| S-05 | One navigation shell, three lessons, one Studio. |
| S-06 | SVG graph with effective flow widths, offline/disconnected/saturated states, named components and visible limit. Usability study pending. |
| S-07 | Draft licenses, contribution/security/conduct files, PR/issue templates, CI. Owner licensing approval and actual CI run pending. |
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

- Node 22: all four test files passed, including 396 builder conservation cases, 325 shared capacity scenario combinations, 54 failure-policy scenarios and request path assertions.
- JavaScript syntax checks passed.
- Chromium fixture: 36 successful page/viewport/theme runs (6 pages × 3 widths × 2 themes), with targeted interactions, no page errors or page-level horizontal overflow. A homepage mobile overflow was found and fixed. Local HTTP navigation is blocked by the environment (ERR_BLOCKED_BY_ADMINISTRATOR), so fixtures load HTML and inject CSS/JS directly, omitting CSP. This is not evidence of successful HTTP deployment, navigation or CSP enforcement.
- No Safari/Firefox, physical-device, manual screen-reader, full axe, real-user or practitioner sign-off claimed. CI workflow authored but not executed on GitHub. Public release is NO-GO pending those checks and license confirmation. Private version-control baseline is ready for review.
