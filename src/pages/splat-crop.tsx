import React, { Suspense, useEffect, useState } from "react"

import { OrbitControls } from "@react-three/drei"
import { Canvas } from "@react-three/fiber"
import styled from "styled-components"

import {
  Bounds,
  CropControls,
  CropWireframe,
  NO_ROTATION,
  Rotation,
  RotationControls,
  CroppedSplat,
  computeExtent,
  countSplats,
} from "~/src/components/splatCrop"

// Local-only authoring tool. Loads the full-fidelity, uncommitted
// scene-full.splat (regenerate with
//   scripts/ply_to_splat.py Model.ply scene-full.splat --recenter
// ) so you can pick a crop box against every splat instead of the decimated
// mush. The chosen box drives `ply_to_splat.py --crop-box`, which crops the
// full Model.ply *before* the --max-splats cap so the whole decimation budget
// lands inside the region you care about. Not linked from the site; noindex.

const FULL_SPLAT_URL = "/__local/scene-full.splat"
let sceneBufferPromise: Promise<ArrayBuffer> | null = null

const loadSceneBuffer = () => {
  if (!sceneBufferPromise) {
    sceneBufferPromise = fetch(FULL_SPLAT_URL)
      .then(r => {
        if (!r.ok) throw new Error(`${FULL_SPLAT_URL}: HTTP ${r.status}`)
        return r.arrayBuffer()
      })
      .catch(error => {
        sceneBufferPromise = null
        throw error
      })
  }
  return sceneBufferPromise
}

const CropPicker = () => {
  const [buffer, setBuffer] = useState<ArrayBuffer | null>(null)
  // Camera framing, taken from the unrotated extent so rotating doesn't move
  // the camera.
  const [frame, setFrame] = useState<Bounds | null>(null)
  const [extent, setExtent] = useState<Bounds | null>(null)
  const [crop, setCrop] = useState<Bounds | null>(null)
  const [rotation, setRotation] = useState<Rotation>(NO_ROTATION)
  const [appliedRotation, setAppliedRotation] = useState<Rotation>(NO_ROTATION)
  // Crop and rotation are applied together so the filter never runs with a
  // box from one frame and a rotation from another.
  const [applied, setApplied] = useState<{
    crop: Bounds
    rotation: Rotation
  } | null>(null)
  const [splatCount, setSplatCount] = useState(0)
  const [loadError, setLoadError] = useState<Error | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let cancelled = false
    loadSceneBuffer()
      .then(buf => {
        if (!cancelled) setBuffer(buf)
      })
      .catch(error_ => {
        if (!cancelled) setLoadError(error_ as Error)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Debounce the sliders so we don't re-sort / re-filter 3M splats per tick.
  useEffect(() => {
    const t = setTimeout(() => setAppliedRotation(rotation), 250)
    return () => clearTimeout(t)
  }, [rotation])

  // A new rotation changes which world-space box fits the cloud, so recompute
  // the slider extent in the rotated frame and reset the crop to it.
  useEffect(() => {
    if (!buffer) return
    const ext = computeExtent(buffer, appliedRotation)
    setFrame(prev => prev ?? ext)
    setExtent(ext)
    setCrop(ext)
    setApplied({ crop: ext, rotation: appliedRotation })
  }, [buffer, appliedRotation])

  useEffect(() => {
    if (!crop) return
    const t = setTimeout(
      () => setApplied(prev => (prev ? { ...prev, crop } : prev)),
      200,
    )
    return () => clearTimeout(t)
  }, [crop])

  useEffect(() => {
    if (!buffer || !applied) return
    setSplatCount(countSplats(buffer, applied.crop, applied.rotation))
  }, [buffer, applied])

  if (loadError) {
    return (
      <Panel>
        <strong>Failed to load {FULL_SPLAT_URL}</strong>
        <code>{String(loadError.message || loadError)}</code>
        <p>
          Generate it locally (it&apos;s gitignored):
          <br />
          <code>
            python3 scripts/ply_to_splat.py &quot;$GS/Model.ply&quot;
            local-data/scene-full.splat --recenter
          </code>
        </p>
      </Panel>
    )
  }

  if (!buffer || !crop || !extent || !frame || !applied) {
    return <Panel>Buffering scene-full.splat (~95 MB)…</Panel>
  }

  // Frame the camera on the populated extent. COLMAP Y points down, so the
  // camera up-vector is flipped rather than baking a flip into the rotation.
  const cx = (frame.x[0] + frame.x[1]) / 2
  const cy = (frame.y[0] + frame.y[1]) / 2
  const cz = (frame.z[0] + frame.z[1]) / 2
  const radius =
    Math.max(
      frame.x[1] - frame.x[0],
      frame.y[1] - frame.y[0],
      frame.z[1] - frame.z[0],
    ) * 0.5
  const target: [number, number, number] = [cx, cy, cz]
  const distance = radius * 3
  const camPosition: [number, number, number] = [
    target[0] + distance * 0.9,
    target[1] + distance * 0.5,
    target[2] + distance * 0.9,
  ]
  const far = Math.max(1000, distance * 20)

  const command = [
    `python3 scripts/ply_to_splat.py "$GS/Model.ply" static/blog/gaussian/scene.splat \\`,
    `  --recenter \\`,
    ...(applied.rotation.some(Boolean)
      ? [
          `  --rotate ${applied.rotation[0]} ${applied.rotation[1]} ${applied.rotation[2]} \\`,
        ]
      : []),
    `  --crop-box ${[...applied.crop.x, ...applied.crop.y, ...applied.crop.z].join(" ")} \\`,
    `  --max-splats 250000`,
  ].join("\n")

  const copy = () => {
    navigator.clipboard
      ?.writeText(command)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      })
      .catch(() => setCopied(false))
  }

  return (
    <Wrap>
      <Canvas
        camera={{
          position: camPosition,
          up: [0, -1, 0],
          fov: 45,
          near: 0.1,
          far,
        }}
        style={{ height: 520, background: "#0a0a0a", borderRadius: 8 }}
        gl={{ antialias: false }}
      >
        <Suspense fallback={null}>
          <CroppedSplat
            buffer={buffer}
            bounds={applied.crop}
            rotation={applied.rotation}
          />
          <CropWireframe bounds={applied.crop} />
        </Suspense>
        <OrbitControls makeDefault enableDamping target={target} />
      </Canvas>

      <RotationControls rotation={rotation} onChange={setRotation} />

      <CropControls
        extent={extent}
        crop={crop}
        splatCount={splatCount}
        onChange={setCrop}
        onReset={() => setCrop(extent)}
      />

      <Panel>
        <CommandHeader>
          <span>
            Crop-then-decimate command (box is in the recentered frame —
            <code> --recenter</code> reproduces it):
          </span>
          <CopyButton type="button" onClick={copy} disabled={splatCount === 0}>
            {copied ? "Copied" : "Copy"}
          </CopyButton>
        </CommandHeader>
        <pre>{command}</pre>
      </Panel>
    </Wrap>
  )
}

const SplatCropPage = () => {
  if (typeof window === "undefined") return null

  return (
    <Root data-testid="splat-crop-root">
      <h1>Splat crop picker</h1>
      <p>
        Rotate the scene first (changing the rotation resets the crop box), then
        drag the X/Y/Z crop sliders to frame the region you care about against
        the full-resolution splat, then run the command below to regenerate{" "}
        <code>scene.splat</code> cropped-then-decimated to that box.
      </p>
      <CropPicker />
    </Root>
  )
}

export default SplatCropPage

export const Head = () => (
  <>
    <title>splat crop picker</title>
    <meta name="robots" content="noindex,nofollow" />
  </>
)

const Root = styled.main`
  max-width: 900px;
  margin: 0 auto;
  padding: 2rem 1rem;
  font-family: system-ui, sans-serif;

  h1 {
    font-size: 1.5rem;
    margin-bottom: 0.5rem;
  }

  code {
    font-family: monospace;
  }
`

const Wrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
`

const Panel = styled.div`
  padding: 1rem;
  background: #f4f4f5;
  border: 1px solid #d4d4d8;
  border-radius: 8px;
  font-size: 0.9rem;

  pre {
    margin: 0.5rem 0 0;
    padding: 0.75rem;
    background: #0a0a0a;
    color: #e4e4e7;
    border-radius: 6px;
    overflow-x: auto;
    font-size: 0.85em;
    white-space: pre;
  }

  code {
    font-family: monospace;
    word-break: break-all;
  }
`

const CommandHeader = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
`

const CopyButton = styled.button`
  flex: none;
  padding: 4px 14px;
  background: #18181b;
  color: #fff;
  border: none;
  border-radius: 4px;
  font: inherit;
  font-size: 0.85em;
  cursor: pointer;

  &:hover {
    background: #3f3f46;
  }
`
