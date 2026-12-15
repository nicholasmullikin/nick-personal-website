import React from "react"

import surface from "../../static/harp/resources/earth/opening-surface.json"
import { EarthOpening, Map5 } from "./map5"
import { MapGraphics } from "./mapGraphics"

export default function EarthMapPage({ search }: { search: string }) {
  const [loaded, setLoaded] = React.useState(false)
  const opening = !loaded && (
    <div
      role="status"
      aria-label="Loading Earth"
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 1,
        background: surface.background,
        display: "grid",
        placeItems: "center",
        pointerEvents: "none",
      }}
    >
      <EarthOpening />
    </div>
  )
  return (
    <div style={{ height: "100%", position: "relative" }}>
      <MapGraphics height="100%" openingSurface={opening}>
        {opening}
        <Map5 fullWindow search={search} onLoad={() => setLoaded(true)} />
      </MapGraphics>
    </div>
  )
}
