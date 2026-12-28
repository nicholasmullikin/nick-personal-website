import React from "react"
import surface from "../../static/harp/resources/earth/opening-surface.json"
import { earthDemoUrl as exampleUrl } from "../../static/harp/resources/earth/embed"

declare global {
  interface Window {
    drawEarthOpening?: (canvas: HTMLCanvasElement) => void
  }
}

// Gatsby replaces the server canvas. Subsequent page visits start their own flight.
let opening =
  typeof document === "undefined"
    ? null
    : document.querySelector<HTMLCanvasElement>("canvas[data-earth-opening]")

function startOpening(canvas: HTMLCanvasElement | null) {
  if (!canvas || canvas.dataset.flightMs !== undefined) return
  if (opening) {
    const elapsed = opening.dataset.flightMs
    opening = null
    if (elapsed === undefined) return
    canvas.dataset.flightMs = elapsed
  }
  window.drawEarthOpening?.(canvas)
}

export function EarthOpening() {
  return (
    <canvas
      ref={startOpening}
      data-earth-opening=""
      width="224"
      height="224"
      aria-hidden="true"
      style={{ width: "55vmin", height: "55vmin" }}
    />
  )
}

export function earthDemoUrl(
  search = "",
  fullWindow = false,
  backdrop = false,
) {
  return (
    "/harp/" +
    exampleUrl({
      search,
      fullWindow,
      backdrop,
      mapboxToken: process.env.GATSBY_MAPBOX_TOKEN,
      terrainPack: process.env.GATSBY_EARTH_TERRAIN_PACK,
      googleMapsKey: process.env.GATSBY_GOOGLE_MAPS_API_KEY,
    })
  )
}

export function Map5({
  fullWindow = false,
  search = "",
  onLoad,
}: {
  fullWindow?: boolean
  search?: string
  onLoad?: () => void
}) {
  const src = earthDemoUrl(search, fullWindow)

  return (
    <iframe
      onLoad={onLoad}
      allowFullScreen
      data-earth-viewer={fullWindow ? "" : undefined}
      title="harp.gl globe with atmosphere"
      src={src}
      loading={fullWindow ? "eager" : "lazy"}
      style={{
        width: "100%",
        display: "block",
        height: fullWindow ? "100%" : "500px",
        border: 0,
        borderRadius: fullWindow ? 0 : 8,
        background: surface.background,
      }}
    />
  )
}
