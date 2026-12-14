import React, { Suspense, useEffect, useMemo, useState } from "react"

import { OrbitControls } from "@react-three/drei"
import { Canvas, useLoader, useThree } from "@react-three/fiber"
import styled from "styled-components"
import * as THREE from "three"
import { PLYLoader } from "three/examples/jsm/loaders/PLYLoader.js"

import {
  Bounds,
  CropControls,
  CropWireframe,
  CroppedSplat,
  computeExtent,
  countSplats,
} from "./splatCrop"

const POINT_CLOUD_URL = "/blog/gaussian/points.ply"
const SPLAT_URL = "/blog/gaussian/scene.splat"

// One viewer crashing (e.g. drei's Splat throwing because a CDN stripped
// Content-Length during brotli encoding) shouldn't take down the other.
class ViewerBoundary extends React.Component<
  { children: React.ReactNode; label: string },
  { error: Error | null }
> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  componentDidCatch(error: Error) {
    console.error("GaussianSplatBlock viewer failed:", error)
  }
  render() {
    if (this.state.error) {
      return (
        <ErrorSlot>
          {this.props.label} failed to load:{" "}
          <code>{String(this.state.error.message || this.state.error)}</code>
        </ErrorSlot>
      )
    }
    return this.props.children
  }
}

const PointCloud = () => {
  const geometry = useLoader(PLYLoader, POINT_CLOUD_URL) as THREE.BufferGeometry
  const camera = useThree(state => state.camera)

  const { centered, target, distance } = useMemo(() => {
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
    const bb = geometry.boundingBox!
    const center = new THREE.Vector3()
    bb.getCenter(center)
    const cloned = geometry.clone()
    cloned.translate(-center.x, -center.y, -center.z)
    const radius = geometry.boundingSphere?.radius ?? 1
    return {
      centered: cloned,
      target: new THREE.Vector3(0, 0, 0),
      distance: radius * 2.2,
    }
  }, [geometry])

  React.useEffect(() => {
    camera.position.set(distance, distance * 0.5, distance)
    camera.lookAt(target)
    camera.updateProjectionMatrix()
  }, [camera, distance, target])

  return (
    <points geometry={centered} frustumCulled={false}>
      <pointsMaterial size={0.015} sizeAttenuation vertexColors />
    </points>
  )
}

const SplatViewer = () => {
  const [buffer, setBuffer] = useState<ArrayBuffer | null>(null)
  const [extent, setExtent] = useState<Bounds | null>(null)
  const [crop, setCrop] = useState<Bounds | null>(null)
  const [appliedCrop, setAppliedCrop] = useState<Bounds | null>(null)
  const [splatCount, setSplatCount] = useState(0)
  const [loadError, setLoadError] = useState<Error | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch(SPLAT_URL)
      .then(r => {
        if (!r.ok) throw new Error(`${SPLAT_URL}: HTTP ${r.status}`)
        return r.arrayBuffer()
      })
      .then(buf => {
        if (cancelled) return
        const ext = computeExtent(buf)
        setBuffer(buf)
        setExtent(ext)
        setCrop(ext)
        setAppliedCrop(ext)
      })
      .catch(error_ => {
        if (!cancelled) setLoadError(error_ as Error)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Debounce the live crop into appliedCrop so we don't rebuild the splat
  // texture on every slider tick.
  useEffect(() => {
    if (!crop) return
    const t = setTimeout(() => setAppliedCrop(crop), 180)
    return () => clearTimeout(t)
  }, [crop])

  useEffect(() => {
    if (!buffer || !appliedCrop) return
    setSplatCount(countSplats(buffer, appliedCrop))
  }, [buffer, appliedCrop])

  if (loadError) throw loadError
  if (!buffer || !crop || !extent || !appliedCrop) {
    return <LoadingSlot>Buffering scene.splat (~8 MB)…</LoadingSlot>
  }

  // Frame the camera on the populated extent, in data space.
  const cx = (extent.x[0] + extent.x[1]) / 2
  const cy = (extent.y[0] + extent.y[1]) / 2
  const cz = (extent.z[0] + extent.z[1]) / 2
  const radius =
    Math.max(
      extent.x[1] - extent.x[0],
      extent.y[1] - extent.y[0],
      extent.z[1] - extent.z[0],
    ) * 0.5
  const target: [number, number, number] = [cx, cy, cz]
  const distance = radius * 3
  const camPosition: [number, number, number] = [
    target[0] + distance * 0.9,
    target[1] + distance * 0.5,
    target[2] + distance * 0.9,
  ]
  const far = Math.max(1000, distance * 20)

  return (
    <>
      <Canvas
        camera={{
          position: camPosition,
          // COLMAP data has Y pointing down; flip the up vector so the cloud
          // renders right-side-up.
          up: [0, -1, 0],
          fov: 45,
          near: 0.1,
          far,
        }}
        style={{ height: 480, background: "#0a0a0a", borderRadius: 8 }}
        gl={{ antialias: false }}
      >
        <Suspense fallback={null}>
          <CroppedSplat buffer={buffer} bounds={appliedCrop} />
          <CropWireframe bounds={appliedCrop} />
        </Suspense>
        <OrbitControls makeDefault enableDamping target={target} />
      </Canvas>
      <CropControls
        extent={extent}
        crop={crop}
        splatCount={splatCount}
        onChange={setCrop}
        onReset={() => setCrop(extent)}
      />
    </>
  )
}

const GaussianSplatBlock = () => {
  if (typeof window === "undefined") return null

  return (
    <Stack>
      <Slot data-testid="gs-point-cloud">
        <h3>COLMAP sparse point cloud</h3>
        <Description>
          The ~67k 3D points triangulated from feature matches across the
          frames, colored from their image observations. Drag to orbit.
        </Description>
        <ViewerBoundary label="Point cloud">
          <Canvas
            camera={{ position: [3, 1.5, 3], fov: 45, near: 0.01, far: 1000 }}
            style={{ height: 400, background: "#0a0a0a", borderRadius: 8 }}
            gl={{ antialias: true }}
          >
            <Suspense fallback={null}>
              <PointCloud />
            </Suspense>
            <OrbitControls makeDefault enableDamping />
          </Canvas>
        </ViewerBoundary>
      </Slot>
      <Slot data-testid="gs-splat">
        <h3>Trained 3D Gaussian Splat</h3>
        <Description>
          The full splat is 736 MB. This is a decimated 250k-splat slice (~8 MB)
          kept by sorting on <code>opacity × volume</code> so the high-impact
          blobs survive. Drag to orbit; expect a couple seconds of load. Pull
          the X/Y/Z sliders below to crop into the cloud — the pink wireframe
          shows the active box, and visible splats are re-filtered on release.
        </Description>
        <ViewerBoundary label="Splat">
          <SplatViewer />
        </ViewerBoundary>
      </Slot>
    </Stack>
  )
}

const Stack = styled.section`
  display: flex;
  flex-direction: column;
  gap: var(--sizing-xl);
  margin-top: var(--sizing-lg);
`

const Slot = styled.div`
  h3 {
    margin-bottom: var(--sizing-xs);
    font-size: 1.25rem;
    font-weight: var(--font-weight-semi-bold);
  }
`

const Description = styled.p`
  margin: 0 0 var(--sizing-xs);
  line-height: 1.5;
`

const ErrorSlot = styled.div`
  padding: var(--sizing-md);
  border: 1px solid var(--color-gray-3);
  border-radius: 8px;
  background: var(--color-gray-2);
  font-size: 0.9rem;

  code {
    word-break: break-all;
  }
`

const LoadingSlot = styled.div`
  height: 480px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0a0a0a;
  color: var(--color-gray-5);
  border-radius: 8px;
`

export default GaussianSplatBlock
