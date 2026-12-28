// The iframe, results dialog and private endpoint share one numeric allowlist.
export const earthLimits = {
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
const browserLimits = {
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
type Measurements<T> = { [K in keyof T]: number | null }
export type EarthMetrics = Measurements<typeof earthLimits>
export type Report = {
  surface: "viewer" | "background" | "page"
  compact: boolean
  restart: boolean
  browser: Measurements<typeof browserLimits>
  earth: EarthMetrics | null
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
export function isReport(value: unknown): value is Report {
  if (!value || typeof value !== "object" || Object.keys(value).length !== 5)
    return false
  const { surface, compact, restart, browser, earth } = value as Record<
    string,
    unknown
  >
  return (
    (surface === "viewer" || surface === "background" || surface === "page") &&
    typeof compact === "boolean" &&
    typeof restart === "boolean" &&
    (!restart || surface === "viewer") &&
    measurements(browser, browserLimits) &&
    browser.durationMs !== null &&
    browser.durationMs >= 10_000 &&
    Number.isInteger(browser.stalls) &&
    ordered(
      browser.p50Ms,
      browser.p90Ms,
      browser.p95Ms,
      browser.p99Ms,
      browser.maxMs,
    ) &&
    (earth === null || (surface !== "page" && isEarthMetrics(earth)))
  )
}
