// The iframe, results dialog and private endpoint share one numeric allowlist.
const previousEarth = {
  firstGlobeMs: 3_600_000,
  texturedMs: 3_600_000,
  frames: 30_000,
  renderFps: 2000,
  renderP50Ms: 60_000,
  renderP90Ms: 60_000,
  renderP95Ms: 60_000,
  renderP99Ms: 60_000,
  renderMaxMs: 60_000,
  startupMs: 60_000,
  stationaryMs: 60_000,
  movingMs: 60_000,
  cpuMs: 60_000,
  gpuMs: 60_000,
  gpuSamples: 30_000,
  cloudCpuMs: 60_000,
  resolveCpuMs: 60_000,
  cloudGpuMs: 60_000,
  resolveGpuMs: 60_000,
  uploadMs: 60_000,
  uploads: 1_000_000,
  uploadBytes: 2 ** 40,
  shaderMs: 60_000,
  linkReadyMs: 60_000,
  shaders: 100_000,
  tiles: 100_000,
  triangles: 1e9,
  width: 65_536,
  height: 65_536,
}
export const earthLimits = {
  ...previousEarth,
  webgl: 2,
  gpuTimer: 1,
  parallelCompile: 1,
  bufferWidth: 65_536,
  bufferHeight: 65_536,
  minWidth: 65_536,
  minHeight: 65_536,
  maxWidth: 65_536,
  maxHeight: 65_536,
  changes: 30_000,
  nativeMs: 60_000,
  scale80Ms: 60_000,
  scale65Ms: 60_000,
  scale50Ms: 60_000,
  otherScaleMs: 60_000,
}
const previousBrowser = {
  responseMs: 3_600_000,
  paintMs: 3_600_000,
  durationMs: 60_000,
  p50Ms: 60_000,
  p90Ms: 60_000,
  p95Ms: 60_000,
  p99Ms: 60_000,
  maxMs: 60_000,
  stalls: 1200,
}
const browserLimits = { ...previousBrowser, dpr: 64 }
type Measurements<T> = { [K in keyof T]: number | null }
export type EarthMetrics = Measurements<typeof earthLimits>
export type Report = {
  surface: "viewer" | "background" | "page"
  compact: boolean
  mode: "manual" | "restart" | "flight"
  family: "Firefox" | "Chromium" | "Edge" | "Safari" | "Other"
  os: string
  gpuModel: string | null
  browser: Measurements<typeof browserLimits>
  earth: EarthMetrics | null
}
const operatingSystem =
  /^(?:Windows(?: 10| 11\+)?|(?:macOS|iOS|iPadOS|Android|ChromeOS)(?: [1-9]\d{0,2})?|Linux|Ubuntu|Fedora|Other)$/

export function isGpuModel(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= 120 &&
    value.trim() === value &&
    /^[a-zA-Z0-9][a-zA-Z0-9 ()_.+-]*(?:, or similar)?$/.test(value)
  )
}
function measurements<T extends Record<string, number>>(
  value: unknown,
  limits: T,
): value is Measurements<T> {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.keys(value).length !== Object.keys(limits).length
  )
    return false
  return Object.entries(limits).every(([key, max]) => {
    const n = (value as Record<string, unknown>)[key]
    return (
      n === null ||
      (typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= max)
    )
  })
}
function ordered(...values: (number | null)[]) {
  return values.every(
    (value, i) => value !== null && (i === 0 || value >= Number(values[i - 1])),
  )
}
export function isEarthMetrics(value: unknown): value is EarthMetrics {
  return (
    measurements(value, earthLimits) &&
    (value.webgl === 1 || value.webgl === 2) &&
    Number.isInteger(value.gpuTimer) &&
    Number.isInteger(value.parallelCompile) &&
    Number.isInteger(value.changes) &&
    validFrames(value)
  )
}
function validFrames(value: Measurements<typeof previousEarth>) {
  return (
    Number.isInteger(value.frames) &&
    Number.isInteger(value.gpuSamples) &&
    (Number(value.frames) < 2 ||
      ordered(
        value.renderP50Ms,
        value.renderP90Ms,
        value.renderP95Ms,
        value.renderP99Ms,
        value.renderMaxMs,
      ))
  )
}
// Tabs open during a rollout can still send the exact v2 or v3 shape.
export function reportVersion(value: unknown) {
  if (!value || typeof value !== "object") return
  const {
    surface,
    compact,
    mode,
    family,
    restart,
    browser,
    earth,
    os,
    gpuModel,
  } = value as Record<string, unknown>
  const legacy = typeof restart === "boolean"
  const device = "os" in value || "gpuModel" in value
  if (Object.keys(value).length !== (legacy ? 5 : device ? 8 : 6)) return
  if (
    device &&
    (legacy ||
      typeof os !== "string" ||
      !operatingSystem.test(os) ||
      (gpuModel !== null && (earth === null || !isGpuModel(gpuModel))))
  )
    return
  if (legacy) {
    if (restart && surface !== "viewer") return
    if (
      earth !== null &&
      (!measurements(earth, previousEarth) || !validFrames(earth))
    )
      return
  } else {
    if (
      family !== "Firefox" &&
      family !== "Chromium" &&
      family !== "Safari" &&
      family !== "Edge" &&
      family !== "Other"
    )
      return
    if (
      mode !== "manual" &&
      !(
        surface === "viewer" &&
        (mode === "restart" || (mode === "flight" && earth !== null))
      )
    )
      return
    if (earth !== null && !isEarthMetrics(earth)) return
  }
  if (
    (surface === "viewer" ||
      surface === "background" ||
      (surface === "page" && earth === null)) &&
    typeof compact === "boolean" &&
    measurements(browser, legacy ? previousBrowser : browserLimits) &&
    browser.durationMs !== null &&
    browser.durationMs >= 10_000 &&
    Number.isInteger(browser.stalls) &&
    ordered(
      browser.p50Ms,
      browser.p90Ms,
      browser.p95Ms,
      browser.p99Ms,
      browser.maxMs,
    )
  )
    return legacy ? "v2" : device ? "v4" : "v3"
}
