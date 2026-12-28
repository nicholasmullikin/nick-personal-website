export const consentKey = "performance-reports-v1"
const lastReport = "performance-report-day"

export function optedIn() {
  try {
    return localStorage.getItem(consentKey) === "on"
  } catch {
    return false
  }
}

export function samplePerformance() {
  const day = new Date().toISOString().slice(0, 10)
  function eligible() {
    return (
      !document.hidden && optedIn() && localStorage.getItem(lastReport) !== day
    )
  }
  if (!eligible()) return

  const controller = new AbortController()
  const start = performance.now()
  let previous = start,
    frame = 0
  const gaps: number[] = []
  function stop() {
    cancelAnimationFrame(frame)
    controller.abort()
  }

  function tick(now: number) {
    if (now > previous) gaps.push(now - previous)
    previous = Math.max(previous, now)
    if (now - start < 10_000) {
      frame = requestAnimationFrame(tick)
      return
    }
    if (!eligible() || gaps.length < 2) return

    const navigation = performance.getEntriesByType("navigation")[0]
    // Gatsby keeps the document's original load timings across route changes.
    const hardLoad =
      navigation && new URL(navigation.name).pathname === location.pathname
    const paint = performance.getEntriesByName("first-contentful-paint")[0]
    const surface = /^\/blog\/earth\/?$/.test(location.pathname)
      ? "viewer"
      : document.querySelector('[data-earth-state="ready"]')
        ? "background"
        : "page"
    const report = {
      surface,
      compact: matchMedia("(max-width: 767px)").matches,
      responseMs:
        hardLoad &&
        typeof PerformanceNavigationTiming !== "undefined" &&
        navigation instanceof PerformanceNavigationTiming
          ? Math.min(60_000, Math.round(navigation.responseStart))
          : null,
      paintMs:
        hardLoad && paint
          ? Math.min(60_000, Math.round(paint.startTime))
          : null,
      p95Ms: Math.min(
        10_000,
        Math.round(
          gaps.sort((a, b) => a - b)[Math.ceil(gaps.length * 0.95) - 1],
        ),
      ),
      stalls: Math.min(200, gaps.filter(ms => ms > 50).length),
    }
    try {
      localStorage.setItem(lastReport, day)
    } catch {
      return
    }
    void fetch("/api/performance/", {
      method: "POST",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      headers: {
        "content-type": "application/json",
        "x-performance-opt-in": "1",
      },
      body: JSON.stringify(report),
      signal: controller.signal,
    }).catch(() => {})
  }
  frame = requestAnimationFrame(tick)
  document.addEventListener("visibilitychange", stop, {
    signal: controller.signal,
  })
  return stop
}
