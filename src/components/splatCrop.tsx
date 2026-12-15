import React, { useEffect, useMemo } from "react"

import { Splat } from "@react-three/drei"
import styled from "styled-components"
import * as THREE from "three"

// antimatter15 .splat row layout: position (3×float32) | scale (3×float32)
// | rgba (4×u8) | rot quaternion (4×u8) = 32 bytes total.
export const SPLAT_ROW = 32

export type Axis = "x" | "y" | "z"
export type Range_ = [number, number]
export type Bounds = { x: Range_; y: Range_; z: Range_ }
// Degrees, applied as a three.js "XYZ" Euler — the same convention as
// `ply_to_splat.py --rotate`.
export type Rotation = [number, number, number]
export const NO_ROTATION: Rotation = [0, 0, 0]

// Keep one stable buffer and Drei loader URL per scene across Gatsby navigation.
const scenes = new Map<string, Promise<ArrayBuffer>>()

export function loadSceneBuffer(url: string) {
  const existing = scenes.get(url)
  if (existing) return existing
  const pending = fetch(url)
    .then(response => {
      if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`)
      return response.arrayBuffer()
    })
    .catch(error => {
      scenes.delete(url)
      throw error
    })
  scenes.set(url, pending)
  return pending
}

const splatUrls = new WeakMap<ArrayBuffer, string>()

export const rotationRadians = (r: Rotation): Rotation =>
  r.map(THREE.MathUtils.degToRad) as Rotation

// Row-major 3x3 of the object rotation, for transforming splat centers into
// the world frame the crop box lives in.
function rotationMatrix(r: Rotation): number[] {
  const e = new THREE.Matrix4().makeRotationFromEuler(
    new THREE.Euler(...rotationRadians(r), "XYZ"),
  ).elements
  return [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]]
}

// Use the 1st/99th percentile per axis instead of absolute min/max so the
// slider range is dominated by the populated region. Outlier splats far
// from the cloud (which usually look like stray speckles anyway) get hidden
// by the initial crop, and resetting goes back to the same trimmed view.
export function computeExtent(
  buffer: ArrayBuffer,
  rotation: Rotation = NO_ROTATION,
): Bounds {
  const n = Math.floor(buffer.byteLength / SPLAT_ROW)
  const view = new DataView(buffer)
  const m = rotationMatrix(rotation)
  const xs = new Float32Array(n)
  const ys = new Float32Array(n)
  const zs = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const off = i * SPLAT_ROW
    const x = view.getFloat32(off, true)
    const y = view.getFloat32(off + 4, true)
    const z = view.getFloat32(off + 8, true)
    xs[i] = m[0] * x + m[1] * y + m[2] * z
    ys[i] = m[3] * x + m[4] * y + m[5] * z
    zs[i] = m[6] * x + m[7] * y + m[8] * z
  }
  xs.sort()
  ys.sort()
  zs.sort()
  const lo = Math.max(0, Math.floor(n * 0.01))
  const hi = Math.min(n - 1, Math.floor(n * 0.99))
  return {
    x: [xs[lo], xs[hi]],
    y: [ys[lo], ys[hi]],
    z: [zs[lo], zs[hi]],
  }
}

export function countSplats(
  buffer: ArrayBuffer,
  bounds: Bounds,
  rotation: Rotation = NO_ROTATION,
): number {
  const n = Math.floor(buffer.byteLength / SPLAT_ROW)
  const view = new DataView(buffer)
  const m = rotationMatrix(rotation)
  let kept = 0
  for (let i = 0; i < n; i++) {
    const off = i * SPLAT_ROW
    const px = view.getFloat32(off, true)
    const py = view.getFloat32(off + 4, true)
    const pz = view.getFloat32(off + 8, true)
    const x = Math.fround(m[0] * px + m[1] * py + m[2] * pz)
    const y = Math.fround(m[3] * px + m[4] * py + m[5] * pz)
    const z = Math.fround(m[6] * px + m[7] * py + m[8] * pz)
    if (
      x >= bounds.x[0] &&
      x <= bounds.x[1] &&
      y >= bounds.y[0] &&
      y <= bounds.y[1] &&
      z >= bounds.z[0] &&
      z <= bounds.z[1]
    ) {
      kept++
    }
  }
  return kept
}

// Keep one loader and sorting worker for the entire editing session. Blob URLs
// also supply Content-Length when the source response used transfer compression.
export function CroppedSplat({
  buffer,
  bounds,
  rotation = NO_ROTATION,
}: {
  buffer: ArrayBuffer
  bounds: Bounds
  rotation?: Rotation
}) {
  const [url, setUrl] = React.useState("")
  useEffect(() => {
    let src = splatUrls.get(buffer)
    if (!src) {
      src = URL.createObjectURL(new Blob([buffer]))
      splatUrls.set(buffer, src)
    }
    setUrl(src)
  }, [buffer])
  return url ? (
    <group rotation={rotationRadians(rotation)}>
      <Splat
        src={url}
        scale={[1, -1, -1]}
        onBeforeRender={(_gl, _scene, _camera, _geometry, material) => {
          const shader = material as THREE.ShaderMaterial
          if (!shader.uniforms.cropMin) {
            // Drei's vertex shader expands each center into a billboard. Clip the whole splat by its center.
            const anchor = "vec4 camspace = modelViewMatrix * center;"
            if (!shader.vertexShader.includes(anchor))
              throw new Error("Unsupported Splat center shader")
            shader.vertexShader =
              "uniform vec3 cropMin, cropMax;\n" +
              shader.vertexShader.replace(
                anchor,
                `
            vec3 p = (modelMatrix * center).xyz;
            if (any(lessThan(p, cropMin)) || any(greaterThan(p, cropMax))) {
              gl_Position = vec4(0., 0., 2., 1.);
              return;
            }
            ${anchor}`,
              )
            shader.uniforms.cropMin = { value: new THREE.Vector3() }
            shader.uniforms.cropMax = { value: new THREE.Vector3() }
            shader.needsUpdate = true
          }
          shader.uniforms.cropMin.value.set(
            bounds.x[0],
            bounds.y[0],
            bounds.z[0],
          )
          shader.uniforms.cropMax.value.set(
            bounds.x[1],
            bounds.y[1],
            bounds.z[1],
          )
          shader.uniformsNeedUpdate = true
        }}
      />
    </group>
  ) : null
}

export const CropWireframe = ({ bounds }: { bounds: Bounds }) => {
  const geometry = useMemo(() => {
    const w = Math.max(bounds.x[1] - bounds.x[0], 1e-4)
    const h = Math.max(bounds.y[1] - bounds.y[0], 1e-4)
    const d = Math.max(bounds.z[1] - bounds.z[0], 1e-4)
    return new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d))
  }, [bounds])

  useEffect(() => () => geometry.dispose(), [geometry])

  const position: [number, number, number] = [
    (bounds.x[0] + bounds.x[1]) / 2,
    (bounds.y[0] + bounds.y[1]) / 2,
    (bounds.z[0] + bounds.z[1]) / 2,
  ]

  return (
    <lineSegments position={position} geometry={geometry}>
      <lineBasicMaterial color="#ff7a8a" transparent opacity={0.7} />
    </lineSegments>
  )
}

export const CropControls = ({
  extent,
  crop,
  splatCount,
  onChange,
  onReset,
}: {
  extent: Bounds
  crop: Bounds
  splatCount: number
  onChange: (next: Bounds) => void
  onReset: () => void
}) => {
  const update = (axis: Axis, side: 0 | 1, raw: number) => {
    const [emin, emax] = extent[axis]
    const span = emax - emin
    const minGap = span * 0.01
    const [curLo, curHi] = crop[axis]
    const next: Range_ =
      side === 0
        ? [Math.max(emin, Math.min(raw, curHi - minGap)), curHi]
        : [curLo, Math.min(emax, Math.max(raw, curLo + minGap))]
    onChange({ ...crop, [axis]: next })
  }

  return (
    <Controls>
      {(["x", "y", "z"] as const).map(axis => {
        const [emin, emax] = extent[axis]
        const span = emax - emin
        const step = span / 200
        return (
          <Row key={axis}>
            <AxisLabel>{axis.toUpperCase()}</AxisLabel>
            <SliderPair>
              <input
                type="range"
                min={emin}
                max={emax}
                step={step}
                value={crop[axis][0]}
                onChange={e => update(axis, 0, +e.target.value)}
                aria-label={`${axis} min`}
              />
              <input
                type="range"
                min={emin}
                max={emax}
                step={step}
                value={crop[axis][1]}
                onChange={e => update(axis, 1, +e.target.value)}
                aria-label={`${axis} max`}
              />
            </SliderPair>
            <Readout>
              {crop[axis][0].toFixed(2)} … {crop[axis][1].toFixed(2)}
            </Readout>
          </Row>
        )
      })}
      <Row>
        <AxisLabel />
        <SplatCount>{splatCount.toLocaleString()} splats visible</SplatCount>
        <ResetButton type="button" onClick={onReset}>
          Reset
        </ResetButton>
      </Row>
    </Controls>
  )
}

export const RotationControls = ({
  rotation,
  onChange,
}: {
  rotation: Rotation
  onChange: (next: Rotation) => void
}) => (
  <Controls>
    {(["x", "y", "z"] as const).map((axis, i) => (
      <Row key={axis}>
        <AxisLabel>{axis.toUpperCase()}</AxisLabel>
        <input
          type="range"
          min={-180}
          max={180}
          step={1}
          value={rotation[i]}
          onChange={e => {
            const next = [...rotation] as Rotation
            next[i] = +e.target.value
            onChange(next)
          }}
          aria-label={`rotate ${axis}`}
          style={{ width: "100%", accentColor: "#7ab8ff" }}
        />
        <Readout>{rotation[i]}°</Readout>
      </Row>
    ))}
    <Row>
      <AxisLabel />
      <SplatCount>rotation (XYZ Euler)</SplatCount>
      <ResetButton type="button" onClick={() => onChange(NO_ROTATION)}>
        Reset
      </ResetButton>
    </Row>
  </Controls>
)

const Controls = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--sizing-xs);
  margin-top: var(--sizing-sm);
  padding: var(--sizing-sm) var(--sizing-md);
  background: var(--color-gray-2);
  border-radius: 8px;
  font-size: 0.9rem;
`

const Row = styled.div`
  display: grid;
  grid-template-columns: 2ch 1fr auto;
  align-items: center;
  gap: var(--sizing-sm);
`

const AxisLabel = styled.span`
  font-family: var(--font-family-monospace, monospace);
  font-weight: var(--font-weight-semi-bold);
  color: #ff7a8a;
`

const SliderPair = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--sizing-xs);

  input[type="range"] {
    width: 100%;
    accent-color: #ff7a8a;
  }
`

const Readout = styled.span`
  font-family: var(--font-family-monospace, monospace);
  font-size: 0.85em;
  color: var(--color-gray-5);
  min-width: 12ch;
  text-align: right;
`

const SplatCount = styled.span`
  font-family: var(--font-family-monospace, monospace);
  font-size: 0.85em;
  color: var(--color-gray-5);
`

const ResetButton = styled.button`
  padding: 4px 12px;
  background: transparent;
  border: 1px solid var(--color-gray-4);
  border-radius: 4px;
  color: inherit;
  font: inherit;
  font-size: 0.85em;
  cursor: pointer;

  &:hover {
    background: var(--color-gray-3);
  }
`
