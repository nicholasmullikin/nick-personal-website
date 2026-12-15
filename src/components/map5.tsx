import React from "react"
import surface from "../../static/harp/resources/earth/opening-surface.json"

const TOKEN = process.env.GATSBY_MAPBOX_TOKEN ?? ""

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

export function earthDemoUrl(search = "", fullWindow = false) {
  const shared = new URLSearchParams(search)
  const params = new URLSearchParams()
  if (TOKEN) params.set("mapbox_token", TOKEN)
  const pack =
    shared.get("terrain_pack") || process.env.GATSBY_EARTH_TERRAIN_PACK
  if (pack) params.set("terrain_pack", pack)
  if (shared.get("terrain") === "mapterhorn")
    params.set("terrain", "mapterhorn")
  const textureCache = shared.get("texture_cache")
  if (textureCache && ["bc7", "etc2", "auto"].includes(textureCache))
    params.set("texture_cache", textureCache)
  const cloud = shared.get("cloud")
  if (cloud && /^(off|[0-9]|10)$/.test(cloud)) params.set("cloud", cloud)
  const glint = shared.get("glint")
  if (glint === "slopes" || glint === "ggx") params.set("glint", glint)
  const reflection = shared.get("reflection")
  if (
    reflection &&
    [
      "auto",
      "baseline",
      "shared",
      "waves",
      "clouds",
      "planar",
      "coastal",
      "mask",
    ].includes(reflection)
  )
    params.set("reflection", reflection)
  else if (fullWindow) params.set("reflection", "auto")
  const wind = shared.get("wind")
  if (wind && ["calm", "breezy", "rough"].includes(wind))
    params.set("wind", wind)
  const imagery = shared.get("imagery")
  if (
    imagery &&
    [
      "worldcover",
      "swissimage",
      "sentinel2",
      "sentinel2-spring",
      "berlin",
      "naip",
    ].includes(imagery)
  )
    params.set("imagery", imagery)
  if (shared.get("nightImagery") === "local")
    params.set("nightImagery", "local")
  if (shared.get("nightDetail") === "city") params.set("nightDetail", "city")
  if (shared.get("layer") === "relief") params.set("layer", "relief")
  const sun = shared.get("sun")
  if (
    sun &&
    Number.isFinite(Number(sun)) &&
    Number(sun) >= 0 &&
    Number(sun) <= 24
  )
    params.set("sun", sun)
  if (shared.get("water") === "0") params.set("water", "0")
  for (const layer of [
    "lamps",
    "lidar",
    "survey",
    "roofs",
    "canopy",
    "shadows",
  ]) {
    if (shared.get(layer) === "1") params.set(layer, "1")
  }
  const view = shared.get("view")
  if (view) params.set("view", view)
  if (process.env.GATSBY_GOOGLE_MAPS_API_KEY)
    params.set("google_maps_key", process.env.GATSBY_GOOGLE_MAPS_API_KEY)
  return "/harp/rendering_globe-atmosphere.html?" + params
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
