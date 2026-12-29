import { isEarthMetrics, type Report } from "../../api/_benchmark"

export function viewer() {
  return document.querySelector<HTMLIFrameElement>("iframe[data-earth-viewer]")
}

function browserFamily(): Report["family"] {
  const ua = navigator.userAgent
  if (/Firefox|FxiOS/.test(ua)) return "Firefox"
  if (/Edg[AiOS]*\//.test(ua)) return "Edge"
  if (/Chrome|Chromium|CriOS/.test(ua)) return "Chromium"
  if (/Safari/.test(ua)) return "Safari"
  return "Other"
}

export function runBenchmark(
  mode: Report["mode"],
  signal: AbortSignal,
  complete: (result: Report | null) => void,
) {
  const full = viewer()
  const iframe =
    full ??
    document.querySelector<HTMLIFrameElement>("[data-earth-background] iframe")
  const surface = full ? "viewer" : iframe ? "background" : "page"
  const path = location.pathname
  const start = performance.now()
  const gaps: number[] = []
  let last = start,
    raf = 0
  const guided = mode === "flight"
  let advance: ((elapsed: number) => void) | undefined
  let finish: (() => unknown) | undefined
  function attach() {
    if (finish || signal.aborted) return
    iframe?.contentWindow?.dispatchEvent(
      new CustomEvent(guided ? "earth-benchmark-flight" : "earth-benchmark", {
        detail: (read: () => unknown, move?: typeof advance) => {
          advance = move
          finish = read
        },
      }),
    )
  }
  const cancel = () => complete(null)
  const timeout = window.setTimeout(cancel, 30_000)
  signal.addEventListener(
    "abort",
    () => {
      clearTimeout(timeout)
      cancelAnimationFrame(raf)
      finish?.()
    },
    { once: true },
  )
  document.addEventListener("visibilitychange", cancel, { signal })
  window.addEventListener("pagehide", cancel, { signal })
  iframe?.addEventListener("earth-benchmark-ready", attach, { signal })
  if (full && mode === "restart") full.contentWindow?.location.reload()
  else attach()
  if (guided) {
    if (!advance || !full) return cancel()
    const inert = full.inert
    full.inert = true
    signal.addEventListener(
      "abort",
      () => {
        full.inert = inert
      },
      { once: true },
    )
    advance(0)
  }

  function tick(now: number) {
    if (path !== location.pathname || (iframe && !iframe.isConnected))
      return cancel()
    if (now > last) gaps.push(now - last)
    last = Math.max(last, now)
    if (now - start < 10_000) {
      advance?.(Math.max(0, now - start))
      raf = requestAnimationFrame(tick)
      return
    }
    if (gaps.length < 2 || document.hidden || now - start > 30_000)
      return cancel()
    gaps.sort((a, b) => a - b)
    const p = (q: number) =>
      Math.round(gaps[Math.ceil(gaps.length * q) - 1] * 100) / 100
    const nav = performance.getEntriesByType("navigation")[0]
    const hardLoad = nav && new URL(nav.name).pathname === path
    const paint = performance.getEntriesByName("first-contentful-paint")[0]
    const metrics = finish?.()
    finish = undefined
    if (guided && !isEarthMetrics(metrics)) return cancel()
    complete({
      surface,
      compact: matchMedia("(max-width: 767px)").matches,
      mode,
      family: browserFamily(),
      browser: {
        dpr: Math.round(devicePixelRatio * 100) / 100,
        durationMs: Math.round(now - start),
        responseMs:
          hardLoad &&
          "responseStart" in nav &&
          typeof nav.responseStart === "number"
            ? Math.round(nav.responseStart)
            : null,
        paintMs: hardLoad && paint ? Math.round(paint.startTime) : null,
        p50Ms: p(0.5),
        p90Ms: p(0.9),
        p95Ms: p(0.95),
        p99Ms: p(0.99),
        maxMs: p(1),
        stalls: gaps.filter(gap => gap > 50).length,
      },
      earth: isEarthMetrics(metrics) ? metrics : null,
    })
  }
  raf = requestAnimationFrame(tick)
}

export async function shareBenchmark(report: Report) {
  const response = await fetch("/api/performance/", {
    method: "POST",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    headers: {
      "content-type": "application/json",
      "x-performance-opt-in": "1",
    },
    body: JSON.stringify(report),
    signal: AbortSignal.timeout(15_000),
  })
  if (response.status !== 204) throw new Error("Benchmark upload failed")
}
