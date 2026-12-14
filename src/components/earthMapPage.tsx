import React from "react"

import surface from "../../static/harp/resources/earth/opening-surface.json"
import { Map5 } from "./map5"
import { MapGraphics } from "./mapGraphics"

export default function EarthMapPage({ search }: { search: string }) {
  return (
    <MapGraphics
      height="100%"
      openingSurface={
        <div role="status" aria-label="Loading Earth"
          style={{ height: "100%", background: surface.background }} />
      }
    >
      <Map5 fullWindow search={search} />
    </MapGraphics>
  )
}
