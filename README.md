# systems.

**Complex systems. Simple thinking.**

An interactive engineering handbook. Follow one storefront from a browser request to capacity failures and retry recovery. Experiment with the architecture in Studio. No accounts, tracking or runtime dependencies.

## Explore

- **One click. A world of work.** — networking, caching and latency.
- **One machine is not enough.** — health-aware routing, capacity and failure.
- **When retries make things worse.** — deadlines, queued work and recovery.
- **Studio** — a drawn, editable capacity graph with failure injection.

## Run locally

```sh
python3 -m http.server 8000
# Open http://localhost:8000
npm test # Node 22+, no install required
```

For integration testing: `python -m pip install playwright==1.57.0`, `python -m playwright install chromium`, then `python tests/browser.py`. The GitHub quality workflow also runs Firefox, WebKit and axe. Test dependencies are not runtime dependencies.

## Architecture and contribution

See [Architecture](docs/ARCHITECTURE.md), [Contributing](CONTRIBUTING.md), [Security](SECURITY.md) and [Review status](REVIEW_STATUS.md). The models are educational abstractions, not production forecasts.

## License

Code: MIT (`LICENSE`). Lesson text and diagrams: CC BY 4.0 (`CONTENT_LICENSE.md`).

## Release status

Release candidate 1.0.0-rc.1. CI runs the model tests and the browser suite (Chromium, Firefox and WebKit, with axe accessibility checks) on every pull request. Once the repository is public, `.github/workflows/pages.yml` publishes the site to GitHub Pages on every merge to main. See the [review status](REVIEW_STATUS.md) for what is verified and what is not.
