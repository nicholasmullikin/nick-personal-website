import { put } from "@vercel/blob"

const response = (status: number) => new Response(null, { status })

function timing(value: unknown, max: number) {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= max
  )
}

export async function POST(request: Request) {
  const { headers } = request
  if (
    headers.get("sec-fetch-site") !== "same-origin" ||
    headers.get("x-performance-opt-in") !== "1" ||
    headers.get("origin") !== new URL(request.url).origin
  )
    return response(403)
  if (headers.get("content-type") !== "application/json") return response(415)
  const size = Number(headers.get("content-length"))
  if (!(size > 0 && size <= 256)) return response(413)
  const report: unknown = await request.json().catch(() => null)
  if (!report || typeof report !== "object" || Object.keys(report).length !== 6)
    return response(400)
  const { surface, compact, responseMs, paintMs, p95Ms, stalls } =
    report as Record<string, unknown>
  if (
    typeof surface !== "string" ||
    !["viewer", "background", "page"].includes(surface) ||
    typeof compact !== "boolean" ||
    !(responseMs === null || timing(responseMs, 60_000)) ||
    !(paintMs === null || timing(paintMs, 60_000)) ||
    !timing(p95Ms, 10_000) ||
    !timing(stalls, 200)
  )
    return response(400)

  try {
    await put(
      "performance/v1/sample.json",
      JSON.stringify({ surface, compact, responseMs, paintMs, p95Ms, stalls }),
      {
        access: "private",
        addRandomSuffix: true,
        ttlDays: 30,
      },
    )
    return response(204)
  } catch {
    return response(503)
  }
}
