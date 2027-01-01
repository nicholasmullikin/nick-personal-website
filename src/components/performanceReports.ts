import { isEarthMetrics, isGpuModel, type Report } from "../../api/_benchmark"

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

export function osFamily(ua: string, touchPoints: number) {
  if (/Android/.test(ua)) return "Android"
  if (/CrOS/.test(ua)) return "ChromeOS"
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1))
    return "iPadOS"
  if (/iPhone|iPod/.test(ua)) return "iOS"
  if (/Windows/.test(ua)) return "Windows"
  if (/Mac OS X|Macintosh/.test(ua)) return "macOS"
  if (/Ubuntu/.test(ua)) return "Ubuntu"
  if (/Fedora/.test(ua)) return "Fedora"
  return /Linux/.test(ua) ? "Linux" : "Other"
}

type PlatformHints = {
  userAgentData?: {
    getHighEntropyValues(keys: string[]): Promise<{ platformVersion?: string }>
  }
}

// Legacy user agents freeze several OS versions, including Windows 10 and 11.
export async function osLabel(
  family: string,
  client: Navigator & PlatformHints,
) {
  if (!/^(Windows|macOS|Android|ChromeOS)$/.test(family)) return family
  try {
    const hints = await client.userAgentData?.getHighEntropyValues([
      "platformVersion",
    ])
    const major = hints?.platformVersion?.split(".")[0]
    if (!major || !/^[1-9]\d{0,2}$/.test(major)) return family
    if (family === "Windows")
      return Number(major) >= 13 ? "Windows 11+" : "Windows 10"
    return `${family} ${major}`
  } catch {
    return family
  }
}

export function gpuLabel(renderer: unknown) {
  if (typeof renderer !== "string") return null
  const software = renderer.match(
    /SwiftShader|llvmpipe|softpipe|lavapipe|Software Rasterizer|Microsoft Basic Render Driver/i,
  )
  if (software) return `Software (${software[0]})`
  // Keep Firefox's "or similar" qualifier. Strip ANGLE's driver and device IDs.
  const model = renderer
    .replace(/^ANGLE \([^,]+, (.+), [^,]+\)$/, "$1")
    .replace(/^ANGLE Metal Renderer: /, "")
    .replace(/^Vulkan [\d.]+ \((.+)\)$/, "$1")
    .replace(/^(NVIDIA|AMD|Intel|Apple|Qualcomm) \1\b/i, "$1")
    .replace(/ Direct3D.*|\/PCIe?\/.*| \((?:radeonsi|RADV|LLVM)\b.*/i, "")
    .replace(/ \(0x[\da-f]+\)$/i, "")
    .trim()
  if (/^(WebKit WebGL|WebGL Renderer|Mozilla|Unknown)$/i.test(model))
    return null
  return isGpuModel(model) ? model : null
}

function readGpu(canvas: HTMLCanvasElement | null, webgl: number | null) {
  if (!canvas?.isConnected) return null
  try {
    const gl =
      webgl === 2 ? canvas.getContext("webgl2") : canvas.getContext("webgl")
    if (!gl || gl.isContextLost()) return null
    const info = gl.getExtension("WEBGL_debug_renderer_info")
    return gpuLabel(
      gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
    )
  } catch {
    return null
  }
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
  // A blocked or slow platform hint must never hold up the timed run.
  let os: string = osFamily(navigator.userAgent, navigator.maxTouchPoints)
  void osLabel(os, navigator).then(label => {
    os = label
  })
  const start = performance.now()
  const gaps: number[] = []
  let last = start,
    raf = 0
  const guided = mode === "flight"
  let advance: ((elapsed: number) => void) | undefined
  let finish: (() => unknown) | undefined
  let canvas: HTMLCanvasElement | null = null
  function attach() {
    if (finish || signal.aborted) return
    iframe?.contentWindow?.dispatchEvent(
      new CustomEvent(guided ? "earth-benchmark-flight" : "earth-benchmark", {
        detail: (read: () => unknown, move?: typeof advance) => {
          advance = move
          finish = read
          // Reuse the initialized renderer's canvas, including after Reload Earth.
          canvas =
            iframe?.contentDocument?.querySelector<HTMLCanvasElement>(
              "canvas#mapCanvas",
            ) ?? null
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
    const earth = isEarthMetrics(metrics) ? metrics : null
    if (guided && !earth) return cancel()
    complete({
      surface,
      compact: matchMedia("(max-width: 767px)").matches,
      mode,
      family: browserFamily(),
      os,
      gpuModel: earth ? readGpu(canvas, earth.webgl) : null,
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
      earth,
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
