# Manual performance benchmarks

Select **Benchmark → Run benchmark** to measure the current view for ten
seconds. Keep the tab visible. For a camera comparison, hold still for a few
seconds and then pan or zoom. The Earth viewer also offers **Reload Earth**
to restart the iframe with its original camera settings. This reuses the
browser cache. It does not reload the host page or clear cached assets.

Results stay in memory until the visitor chooses **Share results** for that
run. Starting another run replaces them. Hiding the page cancels an active
run. There is no automatic sampling, upload, stored opt-in or daily lockout.
The old opt-in preference is ignored.

## Reading the measurements

- Page response and first contentful paint refer to the host document. A
  client-side route change may leave those timings unavailable.
- Browser percentiles summarize animation callbacks. Earth percentiles and
  FPS come from completed renderer draws. Frame times are in milliseconds.
  The stall count uses browser gaps over 50 ms. A paced idle view can have
  long gaps even when CPU and GPU work is cheap.
- Startup, stationary and moving values are mean Earth frame gaps during
  the initial flight, still camera and camera motion. Unobserved phases
  show a dash. A shared camera link can skip the flight entirely.
- Frame CPU time covers the renderer's work between render events, including
  any synchronous waits. GPU time sums timed passes on sampled frames.
  Cloud volume and reconstruction averages include only executions of those
  passes. Orbital coverage, reused clouds and missing GPU timer extensions
  can leave fields empty.
- Upload volume estimates pixels submitted to WebGL, excluding allocations
  without data and generated mipmaps. Upload and shader compile/link times
  total CPU call durations. Mean program readiness measures time from link
  submission until completion is observed at a frame boundary when
  KHR_parallel_shader_compile is available.
- Tile and triangle counts average over rendered frames. Scene dimensions
  reflect the last main render target, which can be smaller during motion.
- First globe measures the opening sphere or first visible draw from iframe
  navigation. Textured view measures the first settled surface after the
  flight at the requested panorama tier, with imagery queues and fades
  complete and local tiles covered. It can remain unavailable when imagery
  is missing or still loading. More detail can stream in after camera changes.
- Unsupported renderers, including the pinned WebGL 1 fallback, still allow
  browser measurements. A dash means the metric was unavailable.

## Private reports

From the linked checkout, run with an authorized Vercel account.

```sh
vercel env run -e production -- node scripts/performance-summary.cjs
```

The summary reads every retained report and groups medians by view, viewport
width (compact through 767 CSS pixels) and run type. It keeps older v1
reports separate. Manual reports use the v2 prefix and expire after about
30 days. Each upload with expiry uses two
[Blob advanced operations](https://vercel.com/docs/vercel-blob/usage-and-pricing).
Listing and reading reports also consume quota. The endpoint validates the
origin, payload size and numeric fields. A client can still forge requests.
Failed uploads leave results available for manual retry.

Run `pnpm test:maps` for validation tests. With the built site running, set
`EARTH_PREVIEW_URL` to its origin and run `node scripts/check-performance-consent.cjs`.
This check intercepts submissions before they reach storage.
