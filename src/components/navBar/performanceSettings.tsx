import React, { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import styled from "styled-components"
import { runBenchmark, shareBenchmark, viewer } from "../performanceReports"
import type { Report } from "../../../api/_benchmark"

const number = (value: number | null) =>
  value === null ? "—" : value.toLocaleString()
const group = (...values: (number | null)[]) => values.map(number).join(" / ")

const modes = {
  manual: "Manual",
  restart: "Reload Earth",
  flight: "Guided flight",
}

function Results({ report }: { report: Report }) {
  const { browser: b, earth: e } = report
  return (
    <>
      <p>
        {report.surface === "viewer"
          ? "Earth viewer"
          : report.surface === "background"
            ? "Earth background"
            : "Page"}{" "}
        · {report.compact ? "Compact" : "Wide"} ·{" "}
        {(Number(b.durationMs) / 1000).toFixed(1)} s{" · "}
        {report.family} · {modes[report.mode]}
      </p>
      <dl>
        <dt>Operating system</dt>
        <dd>{report.os}</dd>
        <dt>GPU reported by WebGL</dt>
        <dd>{report.gpuModel ?? "Unavailable"}</dd>
        <dt>Device pixel ratio</dt>
        <dd>{number(b.dpr)}</dd>
        <dt>Page response / first paint</dt>
        <dd>{group(b.responseMs, b.paintMs)} ms</dd>
        <dt>Browser P50 / P90 / P95 / P99</dt>
        <dd>{group(b.p50Ms, b.p90Ms, b.p95Ms, b.p99Ms)} ms</dd>
        <dt>Longest gap / stalls over 50 ms</dt>
        <dd>
          {number(b.maxMs)} ms / {b.stalls}
        </dd>
        {e && (
          <>
            <dt>Earth frames / FPS</dt>
            <dd>{group(e.frames, e.renderFps)}</dd>
            <dt>Earth P50 / P90 / P95 / P99</dt>
            <dd>
              {group(
                e.renderP50Ms,
                e.renderP90Ms,
                e.renderP95Ms,
                e.renderP99Ms,
              )}{" "}
              ms
            </dd>
            <dt>Longest Earth frame gap</dt>
            <dd>{number(e.renderMaxMs)} ms</dd>
            <dt>Startup / still / moving</dt>
            <dd>{group(e.startupMs, e.stationaryMs, e.movingMs)} ms</dd>
            <dt>Frame CPU / GPU</dt>
            <dd>{group(e.cpuMs, e.gpuMs)} ms</dd>
            <dt>WebGL / GPU timer / parallel compile</dt>
            <dd>
              {e.webgl} / {e.gpuTimer ? "Yes" : "No"} /{" "}
              {e.parallelCompile ? "Yes" : "No"}
            </dd>
            <dt>GPU samples</dt>
            <dd>{e.gpuSamples}</dd>
            <dt>Cloud volume CPU / GPU</dt>
            <dd>{group(e.cloudCpuMs, e.cloudGpuMs)} ms</dd>
            <dt>Cloud resolve CPU / GPU</dt>
            <dd>{group(e.resolveCpuMs, e.resolveGpuMs)} ms</dd>
            <dt>Texture uploads</dt>
            <dd>
              {e.uploads} · {(Number(e.uploadBytes) / 1_048_576).toFixed(2)} MiB
              · {number(e.uploadMs)} ms
            </dd>
            <dt>Shaders / compile + link</dt>
            <dd>
              {e.shaders} / {number(e.shaderMs)} ms
            </dd>
            <dt>Mean program readiness</dt>
            <dd>{number(e.linkReadyMs)} ms</dd>
            <dt>Tiles / triangles per frame</dt>
            <dd>{group(e.tiles, e.triangles)}</dd>
            <dt>Drawing buffer</dt>
            <dd>
              {number(e.bufferWidth)} × {number(e.bufferHeight)}
            </dd>
            <dt>Smallest / largest scene</dt>
            <dd>
              {number(e.minWidth)} × {number(e.minHeight)} /{" "}
              {number(e.maxWidth)} × {number(e.maxHeight)}
            </dd>
            <dt>Resolution changes</dt>
            <dd>{e.changes}</dd>
            <dt>Time at 100% / 80% / 65% / 50% / other</dt>
            <dd>
              {group(
                e.nativeMs,
                e.scale80Ms,
                e.scale65Ms,
                e.scale50Ms,
                e.otherScaleMs,
              )}{" "}
              ms
            </dd>
            <dt>Last scene resolution</dt>
            <dd>
              {number(e.width)} × {number(e.height)}
            </dd>
            <dt>First globe / textured view</dt>
            <dd>{group(e.firstGlobeMs, e.texturedMs)} ms</dd>
          </>
        )}
      </dl>
      {e ? (
        <p>
          Phase times average the gaps between draws. Upload and compile times
          measure CPU calls. Globe times start at the last viewer load. A dash
          means no sample.
        </p>
      ) : (
        <p>Only browser timings were available for this run.</p>
      )}
    </>
  )
}

export default function PerformanceSettings({
  closeMenu,
}: {
  closeMenu: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const active = useRef<AbortController | null>(null)
  const [mounted, setMounted] = useState(false)
  const [running, setRunning] = useState(false)
  const [mode, setMode] = useState<Report["mode"]>("manual")
  const [canChooseMode, setCanChooseMode] = useState(false)
  const [result, setResult] = useState<Report | null>(null)
  const [status, setStatus] = useState<
    "idle" | "sending" | "sent" | "error" | "cancelled"
  >("idle")
  useEffect(() => {
    setMounted(true)
    return () => active.current?.abort()
  }, [])
  useEffect(() => {
    const panel = dialog.current
    if (!result || !panel?.open) return
    // WebKit scrolls long dialogs to the first radio button on open.
    panel.querySelector("h2")?.focus()
    panel.scrollTop = 0
  }, [result])
  function open() {
    setCanChooseMode(!!viewer())
    closeMenu()
    dialog.current?.showModal()
  }
  function stop() {
    active.current?.abort()
    active.current = null
    setRunning(false)
  }
  function run() {
    dialog.current?.close()
    setResult(null)
    setStatus("idle")
    setRunning(true)
    const controller = new AbortController()
    active.current = controller
    runBenchmark(viewer() ? mode : "manual", controller.signal, report => {
      stop()
      setResult(report)
      if (!report) setStatus("cancelled")
      open()
    })
  }
  async function share() {
    if (!result) return
    setStatus("sending")
    try {
      await shareBenchmark(result)
      setStatus("sent")
    } catch {
      setStatus("error")
    }
  }
  return (
    <>
      <Trigger
        type="button"
        disabled={!mounted || running}
        aria-haspopup="dialog"
        onClick={() => {
          if (!running) open()
        }}
      >
        Benchmark
      </Trigger>
      {mounted &&
        createPortal(
          <>
            {running && (
              <Stop type="button" onClick={stop}>
                Benchmark running · Cancel
              </Stop>
            )}
            <Settings
              ref={dialog}
              aria-labelledby="benchmark-title"
              onKeyDown={event => event.stopPropagation()}
            >
              <h2 id="benchmark-title" tabIndex={-1}>
                {result ? "Benchmark results" : "Performance benchmark"}
              </h2>
              {result ? (
                <Results report={result} />
              ) : (
                <p>
                  Run a 10-second test in this tab. You can review timings, OS
                  and GPU details before deciding whether to share them.
                </p>
              )}
              {status === "cancelled" && (
                <p role="alert">
                  Test interrupted. Keep this tab visible for the full run.
                  {mode === "flight" &&
                    " Wait for the Earth opening to finish. Guided flight requires the WebGL 2 viewer."}
                </p>
              )}
              {canChooseMode && (
                <fieldset>
                  <legend>Camera</legend>
                  {(["manual", "restart", "flight"] as const).map(key => (
                    <label key={key}>
                      <input
                        type="radio"
                        name="benchmark-mode"
                        checked={mode === key}
                        onChange={() => setMode(key)}
                      />
                      {modes[key]}
                    </label>
                  ))}
                  <p>
                    {mode === "flight"
                      ? "Zoom, pan and tilt over San Francisco Bay, then return to your view."
                      : mode === "restart"
                        ? "Reset the camera and measure startup with the current browser cache."
                        : "Hold still for a few seconds, then pan or zoom."}
                  </p>
                </fieldset>
              )}
              {result && (
                <p>
                  Your browser may report an approximate GPU model. Sharing
                  saves these results, including the OS and GPU shown above, in
                  private Vercel storage for about 30 days. The report omits
                  URLs, location and personal IDs.
                </p>
              )}
              {status === "error" && (
                <p role="alert">
                  Couldn’t send this report. Your results are still here.
                </p>
              )}
              <form method="dialog">
                <button type="submit">Close</button>
                <button
                  type="button"
                  disabled={status === "sending"}
                  onClick={run}
                >
                  {result ? "Run again" : "Run benchmark"}
                </button>
                {result && (
                  <button
                    type="button"
                    disabled={status === "sending" || status === "sent"}
                    onClick={share}
                  >
                    {status === "sent"
                      ? "Shared"
                      : status === "sending"
                        ? "Sharing…"
                        : "Share results"}
                  </button>
                )}
              </form>
            </Settings>
          </>,
          document.body,
        )}
    </>
  )
}
const Stop = styled.button`
  position: fixed;
  bottom: 1rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10001;
  padding: 0.6rem 1rem;
  border: 0;
  border-radius: 0.6rem;
  color: white;
  background: #122235;
  cursor: pointer;
  white-space: nowrap;
`
const Trigger = styled.button`
  background: none;
  border: 0;
  font: inherit;
  color: inherit;
  cursor: pointer;
  padding: 0.5rem 0;
  &:hover,
  &:focus-visible {
    color: var(--color-blue);
  }
`
const Settings = styled.dialog`
  position: fixed;
  inset: 0;
  box-sizing: border-box;
  && {
    margin: auto;
  }
  width: min(39rem, 100vw - 2rem);
  max-height: calc(100dvh - 2rem);
  padding: 1.15rem;
  border: 1px solid var(--color-divider);
  border-radius: 1rem;
  color: var(--color-text);
  background: var(--color-post-background);
  font:
    normal 1rem/1.55 system-ui,
    sans-serif;
  text-align: left;
  &::backdrop {
    background: #0009;
  }
  h2 {
    font-size: 1.25rem;
  }
  p {
    margin: 0.7rem 0;
    font-size: 0.92rem;
  }
  fieldset {
    display: flex;
    flex-wrap: wrap;
    gap: 0 1rem;
    border: 1px solid var(--color-divider);
    border-radius: 0.6rem;
    min-width: 0;
  }
  label {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    cursor: pointer;
    font-size: 0.92rem;
    font-weight: 600;
  }
  input {
    width: 1.2rem;
    height: 1.2rem;
  }
  dl {
    display: grid;
    grid-template-columns: auto auto;
    gap: 0.15rem 0.8rem;
    line-height: 1.4;
    font-size: 0.9rem;
    font-variant-numeric: tabular-nums;
  }
  dd {
    text-align: right;
    margin: 0;
    overflow-wrap: anywhere;
  }
  @media (max-width: 500px) {
    dl {
      grid-template-columns: 1fr;
    }
    dd {
      text-align: left;
      font-weight: 600;
      margin-bottom: 0.25rem;
    }
  }
  form {
    display: flex;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 1rem;
    text-align: right;
  }
  button:disabled {
    opacity: 0.65;
  }
  form button {
    background: var(--color-text);
    color: var(--color-post-background);
    padding: 0.55rem 1rem;
    border: 0;
    border-radius: 0.5rem;
    cursor: pointer;
    font: inherit;
  }
`
