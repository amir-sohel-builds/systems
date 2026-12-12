# systems.

**Complex systems. Simple thinking.**

An interactive engineering handbook. Follow one storefront from a browser request to capacity failures and retry recovery. Experiment with the architecture in Studio. No accounts, tracking or runtime dependencies.

## Explore

- **Foundations**: the building blocks, one interactive lesson each: the request path, capacity, retries and recovery.
- **Practice**: a plan for the 45-minute design interview, an estimation calculator that shows its working, and the numbers worth knowing.
- **Studio**: build an architecture, take parts offline and watch where the traffic goes.

Coming next: system design walkthroughs (starting with a URL shortener), more foundations, and object design.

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
