# Architecture

Static HTML, CSS, and JavaScript; no build step or runtime dependencies. `builder.js` is a deterministic capacity solver used by Studio, the homepage and the capacity lesson via `capacity.js`. `diagram.js` renders the effective routes and configured inactive links. `request.js` models serial request latency; `failure.js` models a bounded FIFO queue in one-second ticks. These two models are intentionally separate rather than presented as a unified production simulator.

Graph contract: one `client`, at most 20 nodes, stable unique string IDs, directed forward-only edges (`client → lb/app`, `lb → app`, `app → cache/db`, `cache → db`). Capacity is integer requests/s; hit is integer percent. Outages are known node IDs excluding the client. The capacity solver validates input, normalizes cache fallback, distributes traffic equally, and returns successful and dropped counts, node statistics, effective edge flows, and unreachable nodes. A dropped request is not a measured HTTP failure rate. Health checks assume immediate knowledge and do not weight by capacity. Independent database targets do not imply replication.

Failure model: deadlines, per-attempt timeouts, a bounded FIFO queue, retries of timeouts and rejections within a budget, half-open breaker probes, and optional deadline-aware dropping of expired work. See lesson for limits. The models are illustrative and require independent practitioner review before public launch.

Caching: GitHub Pages lets browsers keep files for 10 minutes. Every page links `style.css?v=N` and `script.js?v=N`; when a PR changes any CSS or JS file, bump N on every page so visitors get the new files straight away.
